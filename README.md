# Facetory

Facetory는 정면 얼굴 한 장에서 창작 단서를 얻어, 다른 시대에 태어난 가상 인물의 일대기를 세 장의 한국어 소설로 만드는 서비스입니다. 같은 얼굴로 시대를 바꾸면 기질은 이어지고, 그 시대에 가능했던 선택과 결과가 달라집니다.

관상에서 얼굴을 삶의 이야기로 읽는 방식에 착안했습니다. 이야기의 인물과 개인의 능력·건강·수명·재산 등은 모두 창작입니다.

## 실행

프로젝트는 기존 Cloudflare Workers와 정적 자산 구성을 사용합니다. Bun과 OpenAI API 키가 필요하며 Node.js 22 이상으로 테스트를 실행할 수 있습니다.

```bash
bun install
cp .dev.vars.example .dev.vars
bun run dev
```

Windows PowerShell에서는 복사 명령에 `Copy-Item .dev.vars.example .dev.vars`를 사용할 수 있습니다. 생성한 `.dev.vars`의 `OPENAI_API_KEY`에 프로젝트용 비밀 키를 넣으세요. `OPENAI_MODEL`의 기본값은 `gpt-4.1-mini`입니다. Wrangler가 안내하는 로컬 주소를 열면 됩니다.

카메라는 HTTPS나 localhost와 브라우저 권한이 필요합니다. 보유한 정면 사진도 사용할 수 있습니다. 처음 얼굴을 측정할 때는 MediaPipe 코드와 모델을 내려받습니다. 사진과 얼굴 비율은 브라우저 안에서 처리합니다. Worker와 OpenAI에는 시대, 등장할 인물의 창작 단서와 선택한 사료가 전달됩니다.

배포 환경에서는 Cloudflare Worker에 `OPENAI_API_KEY`를 비밀 값으로 등록하세요. `OPENAI_MODEL`은 서버 환경 변수로 바꿀 수 있습니다. 일대기 한 편당 텍스트 요청을 한 번 보내고, 이미 만든 결과는 현재 페이지에서 다시 보여줍니다. Worker의 지역별 요청 제한은 주소당 60초에 6회입니다.

## 생성 방식

1. MediaPipe Face Landmarker가 광대 너비 대비 눈 사이 간격, 입 너비, 턱 너비를 측정합니다. 이 수치를 창작 규칙에 따라 '사이의 여백', '입가에 멈춘 말' 같은 이야기 단서로 바꿉니다.
2. 서버는 시대와 장면에 따라 사료 카드 일곱 건을 고릅니다. 카드는 시기, 장소, 사료의 사실, 장면에 활용할 소재와 출처를 담습니다.
3. OpenAI Responses API에 카드와 단서를 보내, 가상 인물의 이름과 일터, 관계, 세 장의 본문을 만듭니다. 작품은 공백 포함 2,500~3,200자를 목표로 합니다.
4. 서버가 자료 ID, 장 수, 분량과 사건의 나이 순서를 검사합니다. 연도는 출생연도와 나이로 계산합니다. 선사는 상대 나이로, 기준 연도 이후는 가상 미래로 표시합니다.
5. 본문 뒤에 인물의 기질과 그 모티프에 쓰인 얼굴 측정값을 보여줍니다. 연표, 인물 설정과 참고 자료를 함께 확인할 수 있습니다.

**친구와 함께 쓰기**를 선택하면 두 얼굴이 준비된 뒤, 두 인물의 만남과 선택을 한 편의 소설과 연표에 엮습니다. 혼자 쓴 결과에서도 **친구 넣어 다시 쓰기**로 함께 쓰기로 전환할 수 있습니다.

## 시대 자료

`src/era-references.js`에서 시대별 카드와 원 출처를 편집합니다. 정확한 날짜와 가격을 사용할 때는 자료가 확인하는 기간과 지역을 기록합니다. `evidence`는 참고 사실, `scene`은 이를 활용한 창작 소재입니다.

| 시대 | 배경 자료 |
| --- | --- |
| 한반도 신석기 | 국립중앙박물관의 빗살무늬 토기와 우리역사넷의 토기 제작 설명 |
| 조선 후기 | 조선왕조실록, 승정원일기, 국립중앙박물관 소장 화폐 |
| 대한제국과 이후 | 우리역사넷의 대한제국 자료와 대한자강회월보 |
| 일제강점기와 이후 | 국사편찬위원회의 만국부인, 동광, 광복 자료 |
| 대한민국 현재 | KOSIS 인구·고용 자료와 지역의 교통·상업·기록 자료 |

근현대 잡지 자료는 [국사편찬위원회 제공 XML](https://github.com/ddokbaro/KoreanModernMagazine)을 확인해 발행일과 배경 사실을 다시 썼습니다. 이 XML은 비영리 학술연구용으로 제공됐으므로 원문을 배포물에 포함하지 않습니다. 조선과 선사 등 개괄 자료에서 뽑은 항목은 개별 기록과 대조하며 고증을 보완할 수 있습니다.

## 코드와 검증

- `public/js/face.js`, `public/js/face-inspiration.js`에서 얼굴 측정과 이야기 단서를 처리합니다.
- `public/js/app.js`에서 촬영, 사진 선택, 혼자 또는 친구와 함께 쓰기를 처리합니다.
- `src/story-api.js`, `src/story-generation.js`에 OpenAI 호출과 결과 검사가 있습니다.
- `docs/Facetory-PRD.md`에 프로젝트 기획이 있습니다.

```bash
node --test
```

테스트는 가짜 OpenAI 응답으로 다섯 시대의 자료 선택, 창작 단서, 요청 형식, 소설 분량, 공통 연표와 오류 처리를 검증합니다. 실서비스에서는 본인 사진으로 브라우저 촬영과 모델 응답을 확인하고 여러 사람이 읽는 시간을 재어 분량을 조정합니다.

브라우저는 [MediaPipe Tasks Vision 0.10.21](https://www.npmjs.com/package/@mediapipe/tasks-vision)과 [Face Landmarker 모델](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker)을 사용합니다. MediaPipe 소스 코드는 [Apache License 2.0](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE)으로 제공됩니다. 모델의 이용 조건은 해당 제공자의 배포 문서를 참고하세요. 이 저장소 자체의 라이선스는 별도로 정해져 있지 않습니다.
