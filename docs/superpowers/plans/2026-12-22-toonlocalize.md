# ToonLocalize Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** GitHub에서 번역 실패 복구와 AI 코드 검증 과정을 직접 재현할 수 있는 웹툰 검수 에디터를 만든다.

**Architecture:** 서버에서 이미지별로 원문과 번역문, 영역을 한 번에 추출한다. 브라우저는 원본과 수정 레이어를 분리하고 이미지별 요청 버전을 관리한다. 데모는 같은 응답 형식의 고정 데이터를 사용한다.

**Tech Stack:** Next.js App Router, TypeScript, React useReducer, Canvas 2D, Vitest, Playwright, GitHub Actions

**Spec:** [프로젝트 범위](../specs/toonlocalize.md)

## Global Constraints

- 직접 만든 흰 말풍선 샘플 3장, 한국어 → 영어, PNG 출력
- 키 없이 재현하는 데모와 실제 AI 호출을 구분한다.
- 공개 자료에는 사용 권한이 있는 샘플과 비식별 기록만 쓴다.
- 아래 경로는 새 저장소 루트 기준이다. 각 단계에서 테스트와 구현을 나눠 커밋하고 실제 실행 결과를 기록한다.

## Review Focus

1. 뒤늦은 AI 응답이 수동 수정을 덮어쓰지 않는다.
2. 한 장만 실패하면 해당 장만 다시 요청한다.
3. 영역이 이미지 밖으로 나가면 렌더링 전에 거부한다.
4. 긴 번역문은 저장 전에 넘침을 알린다.
5. 데모는 API 키나 외부 AI 요청 없이 실행된다.

---

### Task 1. 재현 가능한 입력과 응답 계약

**Files** — 생성할 파일은 package.json, package-lock.json, tsconfig.json, app/layout.tsx, app/page.tsx, scripts/samples.mjs, public/demo/{1,2,3}.png, src/analysis.ts, src/demo.ts, tests/analysis.test.ts이다.

**Interfaces** — analyze(image: Blob, id: string): Promise<Bubble[]>을 두 모드에서 공유한다. Bubble은 id, source, target 문자열과 원본 픽셀 단위 x, y, width, height 정수로 구성한다.

- [ ] Next.js와 Vitest를 설정하고 npm test를 vitest run에 연결한다.
- [ ] tests/analysis.test.ts에 800px 폭에서 x=790, width=20인 응답 거부와 데모의 fetch 호출 0회를 명시한다.
- [ ] npm test -- tests/analysis.test.ts로 미구현 실패를 확인한다.
- [ ] SVG와 sharp로 800×1200 샘플 세 장을 만들고 말풍선 내부의 흰 사각형과 원문을 정답 데이터로 저장한다.
- [ ] src/analysis.ts에서 중복 ID, 음수 위치, 0 이하 크기, 경계 초과를 거부하고 src/demo.ts에서 2번의 첫 요청만 실패시킨다.
- [ ] 같은 테스트가 통과하면 샘플과 계약을 커밋한다.

### Task 2. 이미지별 재시도와 편집 보호

**Files** — 생성 src/jobs.ts, tests/jobs.test.ts, app/Editor.tsx. 수정 app/page.tsx.

**Interfaces** — reduceJob(state: Jobs, event: JobEvent): Jobs. 이미지 ID별로 status, requestId, bubbles, editedIds를 보관한다. 이벤트는 start, success, failure, edit이다.

- [ ] tests/jobs.test.ts에서 1번 수정 후 2번 재시도의 요청 횟수가 [1,2,1]이고 1번 수정값이 유지되는지 검사한다.
- [ ] 이전 요청의 success와 failure가 최신 요청 상태를 바꾸지 않는 테스트를 추가한다.
- [ ] npm test -- tests/jobs.test.ts에서 두 시나리오의 실패 원인을 기록한다.
- [ ] 이미지별 요청 번호가 다른 응답은 무시하고 같은 요청에서도 수정된 말풍선의 target을 보존한다.
- [ ] Editor에 이미지 목록, 실패 항목 재시도 버튼, 원문과 번역문 편집란을 연결한다.
- [ ] 동일 테스트가 모두 통과하면 상태 관리 변경을 커밋한다.

### Task 3. 검수와 원본 크기 저장

**Files** — 생성 src/render.ts, e2e/editor.spec.ts, playwright.config.ts. 수정 app/Editor.tsx, package.json, package-lock.json.

**Interfaces** — render(ctx: CanvasRenderingContext2D, image: ImageBitmap, bubbles: Bubble[]): string[]은 넘친 영역 ID를 반환한다.

- [ ] Playwright에서 2번 재시도 후 1번 수정값 유지, 500자 입력 시 저장 차단, 짧게 수정 후 800×1200 PNG 다운로드를 검사한다.
- [ ] npx playwright test e2e/editor.spec.ts로 저장 기능 미구현을 확인한다.
- [ ] 원본을 다시 그리고 흰 영역에 32px부터 14px까지 1px씩 줄이며 measureText로 줄바꿈한다. 최소 크기에서도 넘치면 해당 ID를 표시한다.
- [ ] 미리보기는 CSS로 축소하고 넘침이 없을 때만 원본 캔버스를 toBlob으로 저장한다.
- [ ] 같은 테스트와 다운로드 이미지 육안 검수를 마치고 렌더러를 커밋한다.

### Task 4. 실제 AI 연동과 품질 측정

**Files** — 생성 app/api/analyze/route.ts, src/live.ts, tests/live.test.ts, docs/evaluation.md, .env.example, .gitignore. 수정 app/Editor.tsx.

**Interfaces** — POST /api/analyze는 multipart image를 받아 검증된 Bubble[]을 반환한다. 로컬 실험용으로만 활성화한다.

- [ ] tests/live.test.ts에서 키 누락 시 외부 호출 0회와 503, 범위 밖 응답 시 502를 검사한다.
- [ ] npm test -- tests/live.test.ts로 실패를 확인한다.
- [ ] 서버 전용 환경 변수로 OpenAI Responses API의 이미지 입력 지원 모델을 지정하고 원문, 영어 번역, 흰 영역 내부 좌표를 구조화해 요청한다. Task 1의 검증을 적용한다.
- [ ] 실제 전송 전 대상 이미지를 안내하고 명시적으로 실행할 때만 호출한다. 로컬 환경 파일은 Git에서 제외한다.
- [ ] 테스트 통과 후 샘플별 원문 일치 수, 영역 IoU 0.5 이상 개수, 사람이 수정한 번역과 사유를 기록한다. 키가 없으면 실측은 미실행으로 표시한다.
- [ ] 모델명, 실행일, 표본 수와 함께 실험 기록과 연동 코드를 커밋한다.

### Task 5. GitHub에서 검증 근거 공개 준비

**Files** — 생성 README.md, docs/ai-review.md, docs/demo.gif, .github/workflows/ci.yml.

**Interfaces** — README 첫 화면에서 시연, 검토 기록, 테스트 소스, CI 실행 결과로 이동한다.

- [ ] AI 초안에서 실제로 발견한 문제 하나를 고른다. 재현되지 않은 위험은 예방 테스트로 구분한다.
- [ ] docs/ai-review.md에 AI 제안 요약 → 검토자의 판단 → 재현 명령과 실제 실패 → 수정 diff → 통과 기록을 커밋 링크로 연결한다.
- [ ] CI에서 npm ci, npm test, npx playwright install --with-deps chromium, npx playwright test, npm run build를 순서대로 실행하도록 설정한다.
- [ ] 데모 표시가 보이는 상태에서 1번 수정 → 2번 재시도 → 1번 유지 → PNG 저장을 30초 이내로 녹화한다.
- [ ] README에 시연, 검증 사례 하나, 로컬 실행법, 실제 AI 평가와 한계를 순서대로 배치한다.
- [ ] 새 체크아웃에서 키 없이 CI 명령을 재현하고 git ls-files와 커밋 이력에서 비밀값과 사내 자료가 없는지 확인한 뒤 문서를 커밋한다.
- [ ] 공개 승인을 받은 뒤 지정 계정에 게시하고 로그아웃 상태에서 README 링크와 CI 결과를 확인한다. 지원서에는 검증 사례가 있는 README 섹션의 고정 링크를 사용한다.
