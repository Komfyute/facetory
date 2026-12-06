const VISION_URL =
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/+esm";
const WASM_URL =
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
const MODEL_URL =
    "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const MODEL_LOAD_TIMEOUT_MS = 45_000;

let landmarkerPromise;
const cameraVideos = new WeakMap();

function faceError(code, message, cause) {
    const error = new Error(message, cause === undefined ? undefined : { cause });
    error.code = code;
    return error;
}

async function initializeLandmarker(signal) {
    const { FaceLandmarker, FilesetResolver } = await import(VISION_URL);
    signal.throwIfAborted();
    const vision = await FilesetResolver.forVisionTasks(WASM_URL);
    signal.throwIfAborted();
    const landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_URL },
        runningMode: "IMAGE",
        // A limit of one would make multiple faces indistinguishable from one.
        numFaces: 2,
    });
    if (signal.aborted) {
        landmarker.close();
        throw signal.reason;
    }
    return landmarker;
}

function getLandmarker() {
    if (!landmarkerPromise) {
        const controller = new AbortController();
        let timer;
        const deadline = new Promise((_, reject) => {
            timer = setTimeout(() => {
                const error = faceError(
                    "MODEL_LOAD_TIMEOUT",
                    "얼굴 인식 모델을 불러오는 데 시간이 오래 걸려요. 인터넷 연결을 확인하고 다시 시도해 주세요.",
                );
                controller.abort(error);
                reject(error);
            }, MODEL_LOAD_TIMEOUT_MS);
        });
        landmarkerPromise = Promise.race([initializeLandmarker(controller.signal), deadline])
            .catch((cause) => {
                landmarkerPromise = undefined;
                if (controller.signal.aborted) throw controller.signal.reason;
                throw faceError(
                    "MODEL_LOAD_FAILED",
                    "얼굴 인식 모델을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.",
                    cause,
                );
            })
            .finally(() => clearTimeout(timer));
    }
    return landmarkerPromise;
}

export async function startCamera(video) {
    if (!video || typeof video.play !== "function" || !("srcObject" in video)) {
        throw faceError("INVALID_VIDEO", "카메라를 표시할 비디오 요소가 필요합니다.");
    }
    if (!globalThis.navigator?.mediaDevices?.getUserMedia) {
        throw faceError(
            "CAMERA_UNAVAILABLE",
            "카메라를 사용할 수 없습니다. HTTPS 또는 localhost에서 접속하고 브라우저 설정을 확인해 주세요.",
        );
    }

    let stream;
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "user" },
            audio: false,
        });
        video.srcObject = stream;
        await video.play();
        cameraVideos.set(stream, video);
        return stream;
    } catch (cause) {
        if (stream) {
            stream.getTracks().forEach((track) => track.stop());
            if (video.srcObject === stream) video.srcObject = null;
        }
        if (cause?.name === "NotAllowedError" || cause?.name === "SecurityError") {
            throw faceError(
                "CAMERA_PERMISSION_DENIED",
                "카메라 권한이 거부되었습니다. 브라우저 설정에서 권한을 허용해 주세요.",
                cause,
            );
        }
        if (cause?.name === "NotFoundError" || cause?.name === "OverconstrainedError") {
            throw faceError("CAMERA_UNAVAILABLE", "사용할 수 있는 카메라를 찾지 못했습니다.", cause);
        }
        throw faceError(
            "CAMERA_START_FAILED",
            "카메라를 시작하지 못했습니다. 카메라 연결과 사용 상태를 확인해 주세요.",
            cause,
        );
    }
}

export function stopCamera(stream) {
    if (!stream) return;
    stream.getTracks().forEach((track) => track.stop());
    const video = cameraVideos.get(stream);
    if (video?.srcObject === stream) video.srcObject = null;
    cameraVideos.delete(stream);
}

function sourceSize(source) {
    const width = source?.videoWidth ?? source?.naturalWidth ?? source?.width;
    const height = source?.videoHeight ?? source?.naturalHeight ?? source?.height;
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
        throw faceError(
            "INVALID_IMAGE",
            "이미지나 비디오가 아직 준비되지 않았습니다. 사진을 다시 선택하거나 카메라 화면이 나온 뒤 시도해 주세요.",
        );
    }
    return { width, height };
}

function distance(landmarks, a, b, width, height) {
    const first = landmarks[a];
    const second = landmarks[b];
    if (![first?.x, first?.y, second?.x, second?.y].every(Number.isFinite)) {
        throw faceError("INVALID_FACE", "얼굴 특징을 측정하지 못했습니다. 정면 사진으로 다시 시도해 주세요.");
    }
    return Math.hypot((first.x - second.x) * width, (first.y - second.y) * height);
}

export async function analyzeFace(imageSource, onModelReady) {
    sourceSize(imageSource);
    const landmarker = await getLandmarker();
    const { width, height } = sourceSize(imageSource);
    onModelReady?.();
    let result;
    try {
        result = landmarker.detect(imageSource);
    } catch (cause) {
        throw faceError(
            "FACE_ANALYSIS_FAILED",
            "이미지를 분석하지 못했습니다. 사용할 수 있는 사진이나 카메라 화면인지 확인해 주세요.",
            cause,
        );
    }

    const faces = result.faceLandmarks;
    if (!faces?.length) {
        throw faceError("NO_FACE", "얼굴을 찾지 못했습니다. 얼굴이 잘 보이는 정면 사진으로 다시 시도해 주세요.");
    }
    if (faces.length > 1) {
        throw faceError("MULTIPLE_FACES", "얼굴이 여러 개 감지되었습니다. 한 사람만 나오도록 다시 시도해 주세요.");
    }

    const landmarks = faces[0];
    // All ratios use cheek width (234–454) as the same scale-independent denominator.
    // Eye: inner corners 133–362; mouth: corners 61–291; jaw: 172–397.
    const faceWidth = distance(landmarks, 234, 454, width, height);
    const eyeWidth = distance(landmarks, 133, 362, width, height);
    const mouthWidth = distance(landmarks, 61, 291, width, height);
    const jawWidth = distance(landmarks, 172, 397, width, height);
    const ratios = {
        eyeRatio: eyeWidth / faceWidth,
        mouthRatio: mouthWidth / faceWidth,
        jawRatio: jawWidth / faceWidth,
    };
    if (faceWidth <= 0 || !Object.values(ratios).every((value) => Number.isFinite(value) && value > 0)) {
        throw faceError("INVALID_FACE", "얼굴 비율을 계산하지 못했습니다. 정면 사진으로 다시 시도해 주세요.");
    }
    return ratios;
}
