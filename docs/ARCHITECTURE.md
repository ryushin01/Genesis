# 아키텍처

## 구성

- Next.js 16(App Router, 정적 페이지), React 19, TypeScript, three.js, StyleX, Storybook 10. 서버·DB·API가 없는 정적 홍보 사이트입니다.
- 화면: 인트로(`/`, three.js WebGL 장면)와 메인(`/main`, 흑백), 404·오류 화면. 모델은 `public/models/*.glb`입니다.
- 스타일은 StyleX(`stylex.create`·`stylex.props`)이고 토큰은 `@/shared/ui/tokens.stylex`, 테마는 `shared/ui`의 `createTheme`입니다. 전역 CSS는 `@font-face`와 `@layer reset`만 둡니다(`stylex.config.mjs`).
- Sentry(`@sentry/browser`)와 web-vitals는 화면을 그린 뒤 따로 받고, DSN이 없으면 번들에 넣지 않습니다.

## 폴더 구조(Feature-Sliced Design)

Next의 `app/`과 겹치지 않게 층 이름을 바꿨습니다. `src/_app → _pages → shared`. `src/app`의 라우트 파일은 다시 내보내기만 합니다. `pnpm lint:fsd`(Steiger, `steiger.config.ts`)가 검사합니다.

- 인트로 장면은 `src/_pages/intro`: `config/phoenix.config.ts`(불사조 모델 설정 한 곳), `model/`(문구·타임라인·추종기), `lib/`(장면·셰이더), `lib/scene/`(부품). 비행은 `public/models/phoenix-flight*.glb`의 Blender 타임라인을 따릅니다.

## 동작 규칙

- 동작 줄이기에서는 WebGL 장면을 띄우지 않고, 정지 버튼으로 그리기를 멈출 수 있습니다. 모델을 받지 못하면 CSS 배경으로 바뀝니다.
- 인터넷과 `.env` 없이도 빌드·실행·주요 화면이 되어야 하며 오프라인 E2E가 이를 검사합니다.

## 주요 설계 결정

`docs/adr/`를 봅니다. 장면·스타일·검사의 세부는 `docs/development.md`에 있습니다.
