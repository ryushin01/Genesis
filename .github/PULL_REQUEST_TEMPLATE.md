## 작업 요약

<!-- 무엇을, 왜 바꿨는지 1~3줄 -->

## 관련 이슈

- Closes #

## 변경 종류

- [ ] 기능 추가
- [ ] 버그 수정(실패하는 테스트를 먼저 넣음)
- [ ] 리팩터링·성능
- [ ] 설정·의존성·문서

## 화면 변경 (해당할 때)

<!-- 전/후 스크린샷. 시각 회귀 기준 이미지(e2e/__screenshots__)는 Docker 브라우저(`pnpm visual:docker`)로 다시 만듭니다. -->

## 제출 전 확인

- [ ] `pnpm check`(또는 lint·lint:css·lint:fsd·format:check·typecheck·test:coverage)를 통과했습니다.
- [ ] 비밀값을 `NEXT_PUBLIC_*`나 커밋에 넣지 않았습니다. 새 외부 출처를 쓰면 CSP에 더했습니다.
- [ ] 새 화면은 키보드·접근성(axe, KWCAG 2.2)과 오프라인 검사를 확인했고 sitemap에 더했습니다.
- [ ] 번들 예산·Lighthouse 기준을 낮추지 않았습니다.
- [ ] 버전을 올리는 PR이면 `package.json`, README 배지, `CHANGELOG.md`를 함께 맞췄습니다.
