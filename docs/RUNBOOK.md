# 운영 매뉴얼

## 확인할 곳

- 운영 화면 https://zero.ryushin0.co.kr/ 와 `/main`, `/storybook/`(`/storybook/index.html`은 308로 이곳에 옴)
- GitHub Actions의 CI 실행 결과(`gh run list`), 배포 워크플로(`gh run list -w deploy.yml`)와 Cloudflare Pages 배포 기록
- Sentry(`NEXT_PUBLIC_SENTRY_DSN`을 켰을 때). 브라우저 오류만 모으므로 서버가 없는 정적 사이트라 서버 오류는 없습니다.

## 시나리오별 조치

### 인트로 3D 장면이 안 뜨고 CSS 배경만 보임

모델 받기가 실패했거나 CSP가 막은 경우입니다. `public/models/*.glb`가 200으로 받아지는지, 브라우저 콘솔에 CSP 위반이 있는지 확인합니다. `public/_headers`의 CSP에서 `'wasm-unsafe-eval'`(meshopt 디코더)이나 `blob:`(glTF 텍스처)이 빠졌는지 봅니다. 동작 줄이기 설정에서는 장면을 띄우지 않는 것이 정상입니다.

### 배포가 안 됨 / 배포 한도

`gh run list -w deploy.yml`로 실패 원인을 봅니다. 마지막 단계 '운영 주소 확인'에서 실패했다면 올리기는 끝났지만 운영 주소(`/`, `/main`, `/storybook/`)가 200이 아니거나 화면 제목이 다른 것이므로, 주소를 직접 열어 보고 필요하면 [배포 문서의 되돌리기](DEPLOYMENT.md#되돌리기)를 따릅니다. 저장소 시크릿 `CLOUDFLARE_API_TOKEN`(Pages 편집 권한)·`CLOUDFLARE_ACCOUNT_ID`가 유효한지, Pages 프로젝트 `genesis-ryushin01`이 있는지 확인합니다. 급하면 `pnpm build` 후 `npx wrangler@4.161.0 pages deploy out --project-name genesis-ryushin01 --branch main`으로 직접 올립니다.

### Storybook 주소가 열리지 않음

정적 내보내기에서는 `redirects`가 동작하지 않습니다. Pages가 `/storybook`을 `/storybook/`으로 보내 `index.html`을 내줍니다. `pnpm build`가 Storybook을 먼저 빌드하는지, `public/storybook`이 만들어졌는지 확인합니다.

### 글자가 깨지거나 빠짐

화면 글자를 바꾼 뒤에는 한글 글꼴을 다시 만들어야 합니다(`pnpm fonts`, `pip install fonttools brotli`). 빠진 글자는 단위 테스트가 잡습니다.

### 시각 회귀(`pnpm visual:docker`)가 로컬에서 모두 실패함

이미지 차이가 아니라 5~7ms 만에 `browserType.connect: Target page, context or browser has been closed`로 끝나면 Docker 안의 amd64 Chromium이 뜨지 못한 것입니다. Apple Silicon의 colima가 Rosetta 없이(qemu) 돌 때 그렇습니다(`~/.colima/default/colima.yaml`의 `rosetta: false`). `colima start --vz-rosetta`로 다시 띄우거나(다른 작업의 컨테이너가 없는지 먼저 확인), PR의 CI `visual` 작업으로 확인합니다.

### 인트로와 메인을 오갈 때 화면이 겹쳐 바뀌지 않음

브라우저가 View Transitions API를 지원하지 않거나 동작 줄이기를 켠 경우이며 정상입니다(바로 바뀜). 전환은 루트 레이아웃의 `<ViewTransition>`과 `globals.css`의 `::view-transition-*` 규칙이 맡습니다.

## 사후 정리

원인과 조치를 `CHANGELOG.md`에 남깁니다. 버그는 고치기 전에 실패하는 테스트를 먼저 넣습니다.
