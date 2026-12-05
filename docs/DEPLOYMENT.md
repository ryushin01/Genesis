# 배포

## 환경

| 환경 | 주소                         | 비고                                                           |
| ---- | ---------------------------- | -------------------------------------------------------------- |
| 운영 | https://zero.ryushin0.co.kr/ | Vercel 프로젝트 `genesis`. Storybook은 `/storybook/index.html` |
| 로컬 | http://localhost:3000        | `pnpm dev`. Storybook `pnpm storybook`(http://localhost:6006)  |

`vercel.json`의 `git.deploymentEnabled`로 **`main`만 운영 배포**하고 PR 미리보기 배포는 끕니다. `pnpm build`가 Storybook을 `public/storybook`에 먼저 빌드한 뒤 `next build`를 하므로 사이트와 Storybook이 함께 배포됩니다.

## 환경 변수(이름만)

- `NEXT_PUBLIC_SENTRY_DSN`(선택, 공개 값, 빌드 때 들어감). 없으면 Sentry를 번들에 넣지 않습니다. 비밀값은 없습니다.
- E2E 포트 `E2E_PORT`(기본 3210), 배포본 검사용 `E2E_BASE_URL`.

## 배포 전 점검

`pnpm check`(Prettier·ESLint·Stylelint·FSD·타입·단위 테스트·빌드, E2E, 시각 회귀(Docker), 번들 크기, Lighthouse).

## 배포 절차

1. PR을 squash 병합하면 Vercel이 `main`을 운영에 배포합니다.
2. 병합 커밋의 배포가 READY인지, 운영 주소와 `/main`, `/storybook/index.html`이 200인지 확인합니다. 배포본은 `E2E_BASE_URL`을 지정해 `pnpm e2e:deployed`로 오프라인 검사를 돌릴 수 있습니다.
3. 태그·GitHub 릴리스 `vX.Y.Z`(대상은 병합 커밋 전체 SHA, 본문은 CHANGELOG 절)를 만듭니다.

Vercel Hobby는 계정 전체 하루 100회 배포 한도가 있습니다. 걸리면 병합·릴리스까지만 하고 다음 날 반영합니다.

## 되돌리기

Vercel 대시보드에서 이전 배포를 운영으로 승격(Promote)하거나, 문제를 되돌리는 PR을 병합합니다. 저장하는 데이터가 없어 데이터 복구는 필요 없습니다.
