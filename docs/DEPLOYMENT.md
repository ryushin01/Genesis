# 배포

## 환경

| 환경 | 주소                         | 비고                                                                                                                                                                                                          |
| ---- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 운영 | https://zero.ryushin0.co.kr/ | Cloudflare Pages 프로젝트 `genesis-ryushin01`의 사용자 지정 도메인(Pages 기본 주소 https://genesis-ryushin01.pages.dev/ 도 같은 사이트). Storybook은 `/storybook/`(`/storybook/index.html`은 308로 이곳에 옴) |
| 로컬 | http://localhost:3000        | `pnpm dev`. Storybook `pnpm storybook`(http://localhost:6006)                                                                                                                                                 |

`.github/workflows/deploy.yml`이 **`main` 푸시 때만** `pnpm build`(Storybook을 `public/storybook`에 먼저 빌드한 뒤 `next build`, `output: 'export'`로 `out/` 생성)를 하고 `wrangler pages deploy out`으로 올립니다. 사이트와 Storybook이 함께 배포되고 PR 미리보기 배포는 없습니다. 응답 헤더(CSP 등)는 `public/_headers`(빌드하면 `out/_headers`)이며, 저장소 시크릿은 `CLOUDFLARE_API_TOKEN`(Pages 편집 권한만)·`CLOUDFLARE_ACCOUNT_ID`입니다.

2026-12-06 Vercel 팀이 무료 사용량 초과로 일시 중지되어 Vercel에서 옮겼습니다. 1.5.6부터 대표 주소(canonical·sitemap·Open Graph의 `SITE_URL`, `src/shared/config`)는 `https://zero.ryushin0.co.kr`입니다. Pages 기본 주소도 그대로 열리며 canonical이 대표 주소를 가리킵니다.

### Cloudflare Web Analytics의 CSP 콘솔 오류(무시)

- **현상:** 대표 주소는 Cloudflare를 거치므로 대시보드의 Web Analytics 자동 삽입이 켜져 있으면 Cloudflare가 HTML에 `https://static.cloudflareinsights.com/beacon.min.js`를 끼워 넣습니다. CSP(`public/_headers`의 `script-src`)가 이 출처를 허용하지 않아 스크립트가 막히고 콘솔에 CSP 오류가 남습니다(2026-12-14 운영 `/`·`/main`에서 확인. 2026-12-07에는 끼어들지 않았음). Pages 기본 주소(`https://genesis-ryushin01.pages.dev`)에는 끼어들지 않습니다.
- **결정(2026-12-14, 사용자):** CSP는 바꾸지 않고 이 콘솔 오류는 무시합니다(고칠 대상이 아님). 화면·동작에는 영향이 없고, CSP가 요청을 먼저 막으므로 배포본 오프라인 검사(`pnpm e2e:deployed`)의 "바깥 요청 0개"도 그대로 통과합니다(2026-12-14 확인).
- **나중에 없애려면:** Cloudflare 대시보드의 계정 홈 → Analytics & Logs → Web Analytics → `zero.ryushin0.co.kr` → Manage site에서 자동 설치를 Disable로 바꿉니다(저장소의 배포 토큰과 wrangler 로그인에는 이 권한이 없음).

## 환경 변수(이름만)

- `NEXT_PUBLIC_SENTRY_DSN`(선택, 공개 값, 빌드 때 들어감). 없으면 방문자가 Sentry 청크를 받지 않습니다. 비밀값은 없습니다.
- E2E 포트 `E2E_PORT`(기본 3210), 배포본 검사용 `E2E_BASE_URL`.

## 배포 전 점검

`pnpm check`(ESLint·Stylelint·Prettier·FSD·타입·단위 테스트·빌드, E2E, 시각 회귀(Docker), 번들 크기, Lighthouse). 시각 회귀를 로컬에서 돌릴 수 없으면(개발 가이드 '시각 회귀') PR의 CI `visual` 작업으로 확인합니다.

## 배포 절차

1. PR을 squash 병합하면 `deploy.yml`이 `main`을 운영에 배포합니다.
2. `deploy.yml`의 마지막 단계 '운영 주소 확인'이 대표 주소와 Pages 기본 주소의 `/`, `/main`, `/storybook/`이 200이고 화면 제목이 맞는지 봅니다(틀리면 배포 실행이 실패로 남음). `gh run list -w deploy.yml`로 병합 커밋의 배포가 성공했는지 확인합니다. 배포본은 `E2E_BASE_URL`을 지정해 `pnpm e2e:deployed`로 오프라인 검사를 돌릴 수 있습니다.
3. 태그·GitHub 릴리스 `vX.Y.Z`(대상은 병합 커밋 전체 SHA, 본문은 CHANGELOG 절)를 만듭니다.
4. 버전 백업 `bash ~/Documents/Archive/Backup/backup.sh`를 돌려 `DONE`을 확인합니다.

Cloudflare Pages는 Vercel 같은 하루 배포 한도에 걸리지 않습니다.

## 되돌리기

Cloudflare 대시보드(Workers & Pages > genesis-ryushin01 > Deployments)에서 이전 배포를 롤백하거나, 문제를 되돌리는 PR을 병합합니다. 저장하는 데이터가 없어 데이터 복구는 필요 없습니다.
