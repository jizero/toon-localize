# 말풍선 경고 테스트가 실패한 이유

AI가 작성한 테스트를 자동 실행하고 실패 로그와 코드를 대조한 기록입니다. 별도의 사람 검토는 기록되지 않았습니다.

## 초안과 판단

[초기 테스트](https://github.com/jizero/toon-localize/commit/ac0e18a)는 첫 번역에 W를 500자 입력하고 저장 버튼이 비활성화된 뒤 페이지에서 유일한 경고를 찾아 문구를 확인하도록 했습니다.

저장 차단 검사는 통과했습니다. 다음 단계에서 Playwright가 말풍선 경고와 Next.js 경로 알림을 함께 찾았습니다. 첫 번째 요소만 고르면 DOM 순서에 따라 다른 경고를 검사할 수 있습니다. 검수 카드 안에서 경고를 찾도록 범위를 제한했습니다.

## 실패 재현

[PNG 저장 구현](https://github.com/jizero/toon-localize/commit/4403ec0)이 포함된 [검증 기준 버전](https://github.com/jizero/toon-localize/commit/bb7f59e)에서 초기 테스트만 별도 파일로 복원합니다. 전체 이력이 있는 저장소 루트에서 실행하세요.

```sh
git worktree add --detach ../toon-review bb7f59e
cd ../toon-review
npm ci
npx playwright install --with-deps chromium
git show ac0e18a:e2e/editor.spec.ts > e2e/before.spec.ts
npx playwright test before.spec.ts
```

Chromium에서 재현한 오류의 핵심 부분입니다.

```text
Error: strict mode violation: getByRole('alert') resolved to 2 elements:
```

두 요소는 “말풍선 1에 글이 다 들어가지 않아요. 번역을 줄여 주세요.”를 표시한 문단과 빈 `#__next-route-announcer__`였습니다.

## 수정과 결과

[테스트 수정 diff](https://github.com/jizero/toon-localize/commit/fe6221e)

```diff
- await expect(page.getByRole('alert')).toContainText('말풍선 1')
+ await expect(page.locator('article').getByRole('alert')).toContainText('말풍선 1')
```

같은 작업 트리에서 수정된 테스트만 실행합니다.

```sh
npx playwright test e2e/editor.spec.ts
```

새 체크아웃에서 수정된 브라우저 테스트 2개가 통과했습니다. 긴 문장을 줄이면 800 × 1200 PNG가 다운로드되는 것까지 확인했습니다. 단위 테스트 17개와 프로덕션 빌드도 통과했습니다. [CI 실행 기록](https://github.com/jizero/toon-localize/actions/workflows/ci.yml)에서 이후 결과를 확인할 수 있습니다.

뒤늦게 도착한 응답이 수동 수정을 덮어쓰는 상황은 [예방 테스트](../tests/jobs.test.ts)로 다룹니다. 위에서 재현한 실패는 경고 요소 선택에 관한 것입니다.
