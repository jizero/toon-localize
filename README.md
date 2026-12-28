# ToonLocalize

웹툰 세 장의 한국어 대사를 영어로 검수하는 편집기입니다. 2번 이미지 분석에 실패해도 1번에서 고친 대사를 유지한 채 2번만 다시 요청할 수 있습니다.

이 저장소는 결과물보다 **만드는 과정**을 보여주기 위한 포트폴리오입니다. 스펙과 플랜을 먼저 쓰고, AI 에이전트가 테스트부터 작성해 구현하고, 별도의 리뷰 에이전트가 검토하는 **AI 스펙 주도 개발** 흐름을 커밋 단위로 추적할 수 있습니다.

[시연](#시연) · [개발 과정](#ai-스펙-주도-개발) · [검증 사례](#검증-사례) · [구조](#구조) · [CI 실행 결과](https://github.com/jizero/toon-localize/actions/workflows/ci.yml)

## 시연

1번의 첫 대사를 “Did you catch it?”으로 고친 뒤 2번을 재시도합니다. 목록에 **3 / 3 완료**가 표시되면 1번의 수정 문구를 확인하고 PNG로 저장합니다. 마지막 화면은 다운로드한 파일입니다.

![데모에서 2번을 재시도한 뒤에도 1번의 수정 문구가 유지되는 과정](docs/demo.gif)

재분석이 실패하거나 수정한 말풍선이 결과에서 빠지면 **이전 번역 복원**을 눌러 추가 전송 없이 편집을 이어갈 수 있습니다. 공백만 남긴 말풍선은 원문으로 표시되고 번역을 입력해야 PNG를 저장할 수 있습니다.

## 이 프로젝트에서 보여주려는 것

| 역량 | 근거 |
| --- | --- |
| AI가 쓴 코드를 믿기 전에 검증하는 방식 | 스펙 → 플랜 → 실패하는 테스트 → 구현 → 독립 리뷰 → 회귀 테스트가 모두 커밋으로 남아 있습니다. |
| 실패 상황을 먼저 설계하는 상태 관리 | 이미지별 요청 번호로 늦게 도착한 응답을 버리고, 수동 수정은 재분석 결과보다 우선합니다. ([테스트](tests/jobs.test.ts)) |
| 확장 가능한 프론트엔드 구조 | FSD 레이어, 토큰 기반 디자인 시스템, 단일 API 창구. 레이어 규칙은 [테스트](tests/architecture.test.ts)로 강제합니다. |
| 외부 AI 호출의 안전한 경계 | 키 없는 데모가 기본값이고, 실제 전송은 로컬 opt-in과 이미지별 확인을 거칩니다. ([테스트](tests/live.test.ts)) |

## AI 스펙 주도 개발

```mermaid
flowchart LR
  spec["① 스펙<br/>범위·제외 항목"] --> plan["② 플랜<br/>Task·인터페이스·Review Focus"]
  plan --> red["③ 테스트 먼저<br/>실패 확인 후 커밋"]
  red --> green["④ 구현<br/>같은 테스트 통과"]
  green --> review["⑤ 독립 리뷰 에이전트<br/>사용자가 작업을 끝낼 수 있나?"]
  review -->|발견| regress["⑥ 회귀 테스트 → 수정"]
  regress --> ci["⑦ CI<br/>unit · e2e · build"]
  green --> ci
```

| 단계 | 산출물 |
| --- | --- |
| ① 스펙 | [프로젝트 범위](docs/superpowers/specs/toonlocalize.md): 흰 말풍선 3장, 한→영, 데모와 실제 AI 분리, 배경 복원·세로쓰기는 제외 |
| ② 플랜 | [구현 계획](docs/superpowers/plans/2026-12-22-toonlocalize.md): 5개 Task마다 파일, 인터페이스, 테스트 시나리오를 먼저 정하고 리뷰어가 집중할 위험 5가지를 명시 |
| ③④ 테스트 → 구현 | 구현 Task(1~4)마다 `test:` 커밋 뒤에 `feat:` 커밋이 옵니다. 예: [계약 테스트](https://github.com/jizero/toon-localize/commit/ae3e73a) → [검증 구현](https://github.com/jizero/toon-localize/commit/2e10415), [재시도·늦은 응답 테스트](https://github.com/jizero/toon-localize/commit/69b44fb) → [이미지별 상태 구현](https://github.com/jizero/toon-localize/commit/c23c7b5) |
| ⑤ 독립 리뷰 | Superpowers의 Subagent-driven Development로 구현 에이전트와 리뷰 에이전트를 분리했습니다. 리뷰어는 요구사항 충족 여부와 실패 상황에서도 사용자가 작업을 마칠 수 있는지를 검토합니다. |
| ⑥ 회귀 | 리뷰에서 나온 문제를 [테스트로 먼저 재현](https://github.com/jizero/toon-localize/commit/0b12fca)한 뒤 [수정](https://github.com/jizero/toon-localize/commit/8d6f3f1)했습니다. |
| ⑦ CI | [워크플로](.github/workflows/ci.yml): `npm ci` → `npm test` → Playwright → `next build` |

코드 작성과 테스트 실행은 에이전트가 맡았고, 결과가 맞는지는 사람의 감이 아니라 위 테스트와 CI가 판정하도록 했습니다.

## 검증 사례

**AI 재분석이 실패해도 편집자는 작업을 끝낼 수 있을까?** 독립 리뷰 에이전트가 초기 구현에서 이전 번역이 메모리에 남아 있어도 저장 버튼은 잠긴다는 문제를 발견했습니다. 재분석 실패와 번역 유실을 구분해 사용자가 이전 번역을 복원하고 추가 요청 없이 저장할 수 있게 했습니다.

[회귀 테스트](https://github.com/jizero/toon-localize/blob/c3bc6bd/e2e/editor.spec.ts)에서는 첫 응답을 성공으로, 다음 응답을 HTTP 502로 설정합니다. 복원 후 직접 입력한 `Keep me`가 남아 있고 저장 버튼이 활성화되며 요청 횟수가 2회인지 확인합니다. [수정 내용](https://github.com/jizero/toon-localize/commit/8d6f3f1)에서 상태 전환과 공백 번역 저장 차단을 함께 확인할 수 있습니다.

**AI가 작성한 테스트도 틀릴 수 있다.** 번역문이 말풍선을 넘으면 저장 버튼이 비활성화되고 해당 말풍선에 경고가 표시됩니다. AI가 작성한 초기 테스트는 페이지 전체에서 경고를 찾다가 Next.js의 경로 알림까지 선택해 실패했습니다. 검색 범위를 검수 카드로 좁힌 뒤 같은 입력으로 경고와 저장 차단을 확인했습니다. [초기 테스트의 실패를 재현하고 수정 전후 비교하기](docs/ai-review.md)

**구조 리팩터링에서 단위 테스트가 놓친 회귀.** FSD로 옮기면서 상태 키(`live-1`)가 샘플 ID 자리로 넘어가 실제 AI 분석이 존재하지 않는 이미지를 요청했습니다. 단위 테스트 21개는 통과했고 e2e 1개만 실패했습니다. [원인과 수정](docs/superpowers/specs/fsd-architecture.md#이-구조로-옮기며-잡은-회귀)

## 구조

[Feature-Sliced Design](https://feature-sliced.design/)을 Next.js App Router에 맞춰 적용했습니다. 위 레이어는 아래 레이어만 가져올 수 있고, 다른 슬라이스는 공개 `index`로만 가져옵니다. [아키텍처 문서](docs/superpowers/specs/fsd-architecture.md)에 레이어 규칙, 디자인 시스템, API 흐름 다이어그램과 다른 프로젝트에 적용하는 순서를 정리했습니다.

```text
app/                         Next 라우팅 + 서버 전용 OpenAI 호출 (api/analyze/{route,openai}.ts)
src/
├─ views/studio              위젯 조립, 선택·모드 상태, 캔버스 렌더 훅(저장 가능 여부)
├─ widgets/                  props만 받는 UI 블록
│  ├─ studio-header          브랜드, 데모/실제 AI 전환, PNG 저장
│  ├─ page-list              이미지 목록, 상태, 재시도
│  ├─ preview-stage          원본 크기 캔버스를 CSS로 축소한 미리보기
│  └─ review-panel           원문·번역 편집, 넘침·공백 경고, 복원
├─ features/
│  ├─ analyze-page           useAnalysis: 이미지별 요청 번호 reducer, 데모/실제 전환, 전송 확인
│  └─ export-png             원본 해상도 PNG 다운로드
├─ entities/bubble           Bubble 계약 검증, 캔버스 조판
└─ shared/
   ├─ api                    fetch 단일 창구 (2xx 아니면 ApiError)
   ├─ config                 샘플 ID, 800×1200 크기, 경로
   └─ ui                     디자인 시스템: tokens.css + Button·Badge·Title·Text·TextField·Icon
tests/                       Vitest: 계약, 상태, 서버 경계, API 창구, 아키텍처 규칙
e2e/                         Playwright: 재시도·넘침·저장·모바일·복원 시나리오
```

디자인 시스템은 세 층입니다. 색과 공용 크기·반경은 `tokens.css`의 CSS 변수에만 있고, primitive 컴포넌트는 `@layer ui` 안에서 그 변수를 읽습니다. 위젯은 레이어 밖에서 클래스 하나로 primitive를 덮어쓰므로 CSS 로드 순서에 영향을 받지 않습니다. 브랜드 색을 바꾸려면 토큰 파일 하나만 고치면 됩니다.

## 로컬 실행

Node.js 24와 npm을 기준으로 합니다. 기본 데모는 키 없이 고정 응답을 사용하며 2번의 첫 요청만 의도적으로 실패합니다.

```sh
npm ci
npm run dev -- --hostname 127.0.0.1
```

[로컬 편집기](http://127.0.0.1:3000)를 엽니다. 새로고침하면 수정 내용이 사라지므로 이미지별로 저장하세요.

테스트와 빌드를 실행하려면 개발 서버를 종료한 뒤 아래 명령을 실행하세요.

```sh
npm test
npx playwright install --with-deps chromium
npx playwright test
npm run build
```

## 실제 AI 평가와 한계

실제 모델에 전송한 이미지는 **0장**입니다. 원문 인식률, 영역 정확도, 번역 품질은 아직 측정하지 않았습니다. [평가 절차](docs/evaluation.md)에 따라 로컬에서 실제 분석을 켜면 확인한 이미지가 OpenAI로 전송되며 비용이 발생할 수 있습니다.

직접 제작한 샘플 세 장은 흰 말풍선을 사용합니다. 감지 영역이 어긋나면 원문이 남거나 그림이 가려질 수 있습니다. 복잡한 배경 복원과 세로쓰기는 지원하지 않습니다.
