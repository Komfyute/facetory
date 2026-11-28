# Facetory

얼굴을 소재로 선택한 시대의 가상 인물과 친구 이야기를 만드는 웹 서비스입니다. 관상이나 얼굴로 실제 사람의 성격, 능력, 건강, 수명 또는 미래를 판단할 수 없습니다. 결과의 모든 인물과 수치는 허구입니다.

## 실행

기존 Cloudflare Workers + 정적 자산 구성을 사용합니다. 데이터베이스나 별도 API는 필요하지 않습니다.

```bash
bun install
bun run dev
```

Wrangler가 안내하는 로컬 주소를 브라우저에서 엽니다. 카메라는 브라우저 권한과 보안 컨텍스트(HTTPS 또는 localhost)가 필요합니다. 카메라를 사용할 수 없다면 본인 또는 사용 허락을 받은 사람의 정면 사진을 선택하세요. 사진에는 얼굴이 하나만 있어야 합니다. 사진과 카메라 화면은 브라우저에서 처리합니다.

얼굴 인식 코드와 WASM은 jsDelivr, 모델은 Google Cloud Storage에서 내려받으므로 최초 분석 시 인터넷 연결이 필요합니다. 이 요청에는 일반적인 네트워크 접속 정보가 해당 제공자에게 전달됩니다. 사진이나 얼굴 비율은 이 요청에 포함되지 않습니다. 서비스는 사진이나 얼굴 비율을 서버로 전송하거나 저장하지 않습니다. 얼굴 비율은 현재 페이지의 메모리에만 남으며 새로고침, 페이지를 닫거나 **처음부터 시작하기**를 누르면 사라집니다. 친구 사진은 당사자가 직접 제공하거나 사용을 허락한 경우에만 사용하세요.

## 동작과 구조

- `public/index.html`, `public/css/style.css`: 화면과 스타일.
- `public/js/app.js`: 동의, 카메라·사진 선택, 시대 변경, 결과 표시 및 현재 페이지 상태. 성공적으로 내 얼굴을 다시 입력하면 이전 친구 결과를 지웁니다.
- `public/js/face.js`: MediaPipe Face Landmarker로 얼굴이 정확히 하나인지 확인하고 눈 안쪽 간격, 입 너비, 턱 너비를 광대 너비로 나눈 비율을 계산합니다. 사진을 전송하거나 보관하지 않습니다.
- `public/js/story.js`: 시대 데이터와 결정적인 이야기 생성기. 세 비율을 소수점 둘째 자리로 반올림해 이야기의 씨앗으로 사용합니다. 같은 비율과 시대는 같은 결과를, 같은 비율의 다른 시대는 같은 기질을 만듭니다. 재촬영 시 조명이나 자세, 반올림 경계에 따라 결과가 바뀔 수 있으며 실제 인물의 기질과는 무관합니다.
- `public/js/story.test.js`: 생성 규칙, 시대 전환, 친구 이야기 검증.
- `src/index.ts`, `wrangler.jsonc`: 기존 Worker와 정적 자산 배포 설정. 데이터베이스 연결은 없습니다.

생성기는 정해진 시대별 자료와 문장 템플릿을 사용합니다. 모델이 일대기를 쓰거나 역사적 사실을 검증하지 않습니다. 현재 시대의 가상 미래 판별 기준은 결과의 재현성을 위해 **2026년**으로 고정되어 있으므로 서비스 운영 시 기준 연도와 결과 버전 정책을 검토해야 합니다. 역사 배경과 화폐의 세부 고증, 결과 문체의 다양성, 얼굴 재촬영의 안정성은 추가 검증이 필요합니다.

시대를 수정하려면 `story.js`의 `ERA_DATA`에서 출생 연도, 환경, 사건과 친구 이야기 설정을 함께 수정하고 테스트를 실행하세요. 사건 나이와 실제 시대의 관계는 `yearLabel`에서 처리합니다. 선사시대는 상대 연령이며 현대의 2026년 이후는 가상 미래로 표시합니다. 기획의 역사 배경 참고 자료는 [대한제국 자료](https://contents.history.go.kr/front/nh/view.do?levelId=nh_042_0010), [일제강점기와 광복 자료](https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0334_0010), [신석기 토기](https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=6684&schM=view)입니다. 이야기와 수치는 이 자료의 실존 인물 기록이 아닌 창작 설정입니다.

## 검증

Node.js가 설치되어 있다면 다음 명령으로 생성기 테스트를 실행할 수 있습니다. 테스트용 입력은 실제 얼굴 사진이 아닌 임의의 비율입니다.

```bash
node --test public/js/story.test.js
```

카메라 권한, 실제 얼굴 인식, 모델 다운로드 및 모바일 화면은 HTTPS 또는 localhost의 실제 브라우저에서도 확인해야 합니다.

## 외부 코드와 모델

브라우저는 [MediaPipe Tasks Vision 0.10.21](https://www.npmjs.com/package/@mediapipe/tasks-vision)과 [Face Landmarker 모델](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker)을 사용합니다. MediaPipe 소스 코드는 [Apache License 2.0](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE)으로 배포됩니다. 모델 및 배포 파일의 이용 조건은 해당 제공자의 모델 문서와 배포 조건을 확인하세요. 외부 이미지나 글꼴은 사용하지 않습니다. 이 저장소 자체의 라이선스는 별도로 정해져 있지 않습니다.
