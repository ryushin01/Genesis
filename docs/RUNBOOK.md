# 운영 매뉴얼

## 확인할 곳

- 운영 화면 https://zero.ryushin0.co.kr/ 와 `/main`, `/storybook/index.html`
- GitHub Actions의 CI 실행 결과(`gh run list`), Vercel 배포 상태와 로그
- Sentry(`NEXT_PUBLIC_SENTRY_DSN`을 켰을 때). 브라우저 오류만 모으므로 서버 오류는 Vercel 로그로 봅니다.

## 시나리오별 조치

### 인트로 3D 장면이 안 뜨고 CSS 배경만 보임

모델 받기가 실패했거나 CSP가 막은 경우입니다. `public/models/*.glb`가 200으로 받아지는지, 브라우저 콘솔에 CSP 위반이 있는지 확인합니다. `next.config.ts`의 CSP에서 `'wasm-unsafe-eval'`(meshopt 디코더)이나 `blob:`(glTF 텍스처)이 빠졌는지 봅니다. 동작 줄이기 설정에서는 장면을 띄우지 않는 것이 정상입니다.

### 배포가 안 됨 / 배포 한도

Vercel Hobby의 하루 100회 한도에 걸리면 병합·릴리스까지만 하고 다음 날 반영합니다. `vercel.json`에서 `main`만 배포하는 설정을 유지합니다(PR 미리보기는 꺼 둠).

### Storybook 주소가 열리지 않음

`/storybook`은 정적 폴더라 `next.config.ts`의 `redirects`가 `/storybook/index.html`로 보냅니다. `pnpm build`가 Storybook을 먼저 빌드하는지, `public/storybook`이 만들어졌는지 확인합니다.

### 글자가 깨지거나 빠짐

화면 글자를 바꾼 뒤에는 한글 글꼴을 다시 만들어야 합니다(`pnpm fonts`, `pip install fonttools brotli`). 빠진 글자는 단위 테스트가 잡습니다.

## 사후 정리

원인과 조치를 `CHANGELOG.md`에 남깁니다. 버그는 고치기 전에 실패하는 테스트를 먼저 넣습니다.
