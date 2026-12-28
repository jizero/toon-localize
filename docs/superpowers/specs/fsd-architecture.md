# 프론트엔드 아키텍처: FSD + 토큰 기반 디자인 시스템

다른 Next.js(App Router) 프로젝트에 그대로 옮겨 쓸 수 있도록 정리한 구조 규칙이다. ToonLocalize가 기준 구현이며, 규칙은 [`tests/architecture.test.ts`](../../../tests/architecture.test.ts)가 `src/`와 `app/` 전체에 대해 강제한다.

## 1. 레이어

```mermaid
flowchart TD
  route["app/ (Next 라우팅)<br/>page.tsx · layout.tsx · api/*/route.ts + 서버 전용 연동"]
  views["views<br/>화면 하나 = 상태 소유자"]
  widgets["widgets<br/>독립 UI 블록 (props만 받음)"]
  features["features<br/>사용자 행동: 분석 요청, PNG 저장"]
  entities["entities<br/>도메인 모델: Bubble 계약, 렌더링"]
  shared["shared<br/>api · config · ui(디자인 시스템)"]
  route --> views --> widgets --> features --> entities --> shared
  views -.-> features & entities & shared
  widgets -.-> entities & shared
  features -.-> shared
```

| 레이어 | 이 프로젝트의 슬라이스 | 넣는 것 | 넣지 않는 것 |
| --- | --- | --- | --- |
| `app/` (루트) | `page.tsx`, `layout.tsx`, `api/analyze/{route,openai}.ts` | Next 파일 규칙, 서버 핸들러와 그 핸들러만 쓰는 비밀 키 연동, 전역 CSS import | 화면 로직 |
| `views` | `studio` | 화면에만 있는 상태(선택, 모드), 캔버스 렌더 훅, 위젯 조립 | 도메인 로직, fetch 직접 호출 |
| `widgets` | `studio-header`, `page-list`, `preview-stage`, `review-panel` | props → 마크업, 이벤트 콜백 | 상태 소유, API 호출 |
| `features` | `analyze-page`, `export-png` | 사용자 행동 단위 로직. `useAnalysis` 훅이 작업 reducer, 요청 번호, 데모/실제 전환, 전송 확인을 소유 | 화면 배치 |
| `entities` | `bubble` | 도메인 타입, 검증, 순수 렌더링 | UI 상태, 비밀 키 |
| `shared` | `api`, `config`, `ui` | 도메인을 모르는 공용 코드 | 비즈니스 규칙 |

### Import 규칙 (테스트로 강제)

1. **아래 방향만** 가져온다. `entities`가 `features`를 import하면 실패한다.
2. **같은 레이어의 다른 슬라이스는 금지**다(`shared` 제외). 두 위젯이 같은 걸 필요로 하면 아래 레이어로 내린다.
3. 다른 슬라이스는 **`@/` 별칭 + 공개 index로만** 가져온다. `@/features/analyze-page/model/jobs` 같은 깊은 경로는 실패한다. 루트 `app/`도 같은 규칙을 따른다. 예외는 없다.
4. **같은 슬라이스 안에서는 상대 경로**를 쓴다.
5. `src/` 바로 아래에는 레이어 폴더만 둔다.
6. 검사는 작은따옴표·큰따옴표, `export … from`, 동적 `import()`를 모두 잡는다.

### Next.js에서의 이름 결정

- FSD의 `app` 레이어는 만들지 않는다. 루트 `app/`이 있으면 Next가 `src/app`을 무시해 혼동을 부른다. 전역 스타일은 `app/layout.tsx`에서 `@/shared/ui/tokens.css`를 import한다.
- FSD의 `pages` 레이어는 **`views`** 로 부른다. `src/pages`는 Next의 Pages Router 예약 이름이다.
- 별칭은 `tsconfig.json`의 `"paths": { "@/*": ["./src/*"] }` 하나다. Vitest는 `vitest.config.mts`의 `resolve: { tsconfigPaths: true }`(Vite 8 내장)로 같은 설정을 읽는다.

## 2. 디자인 시스템

```mermaid
flowchart LR
  subgraph T["① Tokens · shared/ui/tokens.css"]
    color["color<br/>text · muted · line · surface<br/>accent · success · danger"]
    type["type<br/>font-body · size xs~lg · weight"]
    shape["shape<br/>radius sm/md/lg · shadow"]
  end
  subgraph P["② Primitives · shared/ui"]
    Button["Button<br/>primary · secondary · link · tag"]
    Badge
    Title["Title<br/>h2/h3 + meta"]
    Text["Text<br/>tone: muted · success · danger"]
    TextField
    Icon
  end
  subgraph W["③ Widgets · 레이아웃 전용 CSS"]
    Header[studio-header]
    List[page-list]
    Stage[preview-stage]
    Panel[review-panel]
  end
  T --> P --> W
  T -. "레이아웃 값만" .-> W
```

규칙:

- **색은 토큰에만 있다.** 어떤 CSS에도 색 값을 직접 쓰지 않는다. 두 곳 이상에서 쓰는 글꼴 크기, 반경, 그림자도 토큰이다. 위젯 하나에서만 쓰는 크기(로고 20px 등)는 그 위젯 CSS에 둔다. 브랜드를 바꾸면 `tokens.css` 한 파일만 고친다.
- 캔버스로 그리는 결과물(`entities/bubble/lib/render.ts`)의 글자색은 토큰을 쓰지 않는다. 내보낸 PNG는 UI 테마를 따라가면 안 되기 때문이다.
- **Primitives는 상태가 없다.** variant/tone 같은 props로 모양만 고르고 나머지 HTML 속성은 그대로 넘긴다. `Button`은 진짜 `<button>`이라 접근성 이름과 `disabled`가 그대로 유지된다.
- **Primitives는 `@layer ui` 안에 있다.** 레이어 밖(unlayered)의 위젯 CSS는 특이도와 CSS 청크 로드 순서에 상관없이 항상 이긴다. 그래서 위젯은 `.cardTitle`, `.save`처럼 클래스 하나로 primitive를 덮어쓴다. `.card .x` 같은 이중 클래스나 `h2` 같은 내부 태그 선택자는 쓰지 않는다.
- 레이어 순서는 `tokens.css`의 `@layer base, ui;`에서 한 번만 선언한다. 리셋(`button { font: inherit }` 등)도 `base` 레이어에 넣는다. 리셋이 레이어 밖에 있으면 요소 선택자가 레이어 안의 클래스를 이겨서 primitive 글꼴이 깨진다.
- 새 모양이 두 위젯에서 필요해지면 primitive나 variant로 올린다. 한 곳에서만 쓰면 위젯 CSS에 둔다.

## 3. API 연동 창구

```mermaid
sequenceDiagram
  participant V as views/studio
  participant F as features/analyze-page
  participant A as shared/api
  participant R as app/api/analyze/route.ts
  participant E as app/api/analyze/openai.ts
  participant O as OpenAI
  V->>F: analysis.analyze(id)
  F->>A: api.blob(sampleUrl) · api.json('/api/analyze')
  A->>R: fetch (2xx 아니면 ApiError)
  R->>E: analyzeSample(image, key, model)
  E->>O: Responses API (서버 키)
  O-->>E: JSON
  E-->>R: validateBubbles
  R-->>A: Bubble[]
  A-->>F: unknown
  F-->>V: validateBubbles → dispatch(success)
```

- 브라우저의 모든 HTTP 호출은 `@/shared/api`의 `api.json` / `api.blob`을 거친다. 2xx가 아니면 `ApiError(status, path)`를 던지므로 호출부는 `try/catch` 하나로 끝난다.
- 엔드포인트별 함수는 그것을 쓰는 feature의 `api/` 폴더에 둔다(`features/analyze-page/api/live.ts`). `shared/api`는 도메인을 모른다.
- 비밀 키를 쓰는 외부 연동은 그것을 부르는 route 옆(`app/api/<name>/`)에 둔다. `src/`에 두지 않으므로 클라이언트 코드가 import할 경로 자체가 없다.
- 응답은 경계에서 한 번 더 검증한다(`validateBubbles`). 서버와 클라이언트 둘 다 같은 함수를 쓴다.

## 4. 새 프로젝트에 적용하는 순서

1. `src/{shared,entities,features,widgets,views}`를 만들고 `tsconfig` 별칭과 `vitest.config.mts`를 추가한다.
2. `tests/architecture.test.ts`를 복사한다. 기존 파일이 레이어 밖에 있으면 여기서 실패한다(RED).
3. `shared/ui/tokens.css`부터 만들고 `app/layout.tsx`에서 import한다. 기존 하드코딩 색상을 토큰으로 옮긴다.
4. 도메인 타입과 검증 → `entities`, 사용자 행동 → `features`, 화면 블록 → `widgets`, 상태 조립 → `views` 순서로 옮긴다. 옮길 때마다 테스트를 돌린다.
5. `fetch`를 `api.*`로 바꾸고, `grep -rn "fetch(" src`에서 `shared/api`와 서버 전용 파일만 남는지 확인한다.
6. e2e와 스크린샷으로 화면이 바뀌지 않았는지 확인한다.

## 이 구조로 옮기며 잡은 회귀

`request(key, …)`는 상태 키(`live-1`)를 analyzer의 두 번째 인자로 넘긴다. 기존 코드는 클로저로 샘플 ID를 잡고 있었는데, analyzer를 `features`로 분리하면서 `/demo/live-1.png`를 요청하게 됐다. 단위 테스트는 통과했고 e2e "전송 취소 및 재분석 실패 후 추가 전송 없이 복원"만 실패했다. 이후 리뷰를 반영해 `createRequester(jobKey, run)`이 작업 키와 실행 함수를 따로 받게 바꿨고, analyzer는 샘플 ID만 받는다. 같은 e2e가 이제 요청 헤더 `x-confirm-image`가 `'1'`인지 직접 확인한다. **레이어를 나눌 때는 상태 키와 도메인 ID가 섞여 전달되는 곳을 먼저 찾는다.**
