# 운영 매뉴얼

## 확인할 곳

- 운영 화면 https://genesis-ryushin01.pages.dev/ 와 `/main`, `/storybook/index.html`
- GitHub Actions의 CI 실행 결과(`gh run list`), 배포 워크플로(`gh run list -w deploy.yml`)와 Cloudflare Pages 배포 기록
- Sentry(`NEXT_PUBLIC_SENTRY_DSN`을 켰을 때). 브라우저 오류만 모으므로 서버가 없는 정적 사이트라 서버 오류는 없습니다.

## 시나리오별 조치

### 인트로 3D 장면이 안 뜨고 CSS 배경만 보임

모델 받기가 실패했거나 CSP가 막은 경우입니다. `public/models/*.glb`가 200으로 받아지는지, 브라우저 콘솔에 CSP 위반이 있는지 확인합니다. `public/_headers`의 CSP에서 `'wasm-unsafe-eval'`(meshopt 디코더)이나 `blob:`(glTF 텍스처)이 빠졌는지 봅니다. 동작 줄이기 설정에서는 장면을 띄우지 않는 것이 정상입니다.

### 배포가 안 됨 / 배포 한도

`gh run list -w deploy.yml`로 실패 원인을 봅니다. 저장소 시크릿 `CLOUDFLARE_API_TOKEN`(Pages 편집 권한)·`CLOUDFLARE_ACCOUNT_ID`가 유효한지, Pages 프로젝트 `genesis-ryushin01`이 있는지 확인합니다. 급하면 `pnpm build` 후 `npx wrangler@4.161.0 pages deploy out --project-name genesis-ryushin01 --branch main`으로 직접 올립니다.

### Storybook 주소가 열리지 않음

정적 내보내기에서는 `redirects`가 동작하지 않습니다. Pages가 `/storybook`을 `/storybook/`으로 보내 `index.html`을 내줍니다. `pnpm build`가 Storybook을 먼저 빌드하는지, `public/storybook`이 만들어졌는지 확인합니다.

### 글자가 깨지거나 빠짐

화면 글자를 바꾼 뒤에는 한글 글꼴을 다시 만들어야 합니다(`pnpm fonts`, `pip install fonttools brotli`). 빠진 글자는 단위 테스트가 잡습니다.

## 사후 정리

원인과 조치를 `CHANGELOG.md`에 남깁니다. 버그는 고치기 전에 실패하는 테스트를 먼저 넣습니다.
