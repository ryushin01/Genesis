# 아키텍처

## 구성

- Next.js 16(App Router, 정적 페이지), React 19, TypeScript, three.js, StyleX, Storybook 10. 서버·DB·API가 없는 정적 홍보 사이트입니다.
- 화면: 인트로(`/`, three.js WebGL 장면)와 메인(`/main`, 흑백), 404·오류 화면. 모델은 `public/models/*.glb`입니다.
- 스타일은 StyleX(`stylex.create`·`stylex.props`)이고 토큰은 `@/shared/ui/tokens.stylex`, 테마는 `shared/ui`의 `createTheme`입니다. 전역 CSS는 `@font-face`와 `@layer reset`만 둡니다(`stylex.config.mjs`).
- 화면: 서버 컴포넌트(빌드 때 HTML)가 기본이고, 브라우저에서 움직이는 부분만 클라이언트 컴포넌트입니다(`IntroExperience`, 메인의 `SiteMenu`·`BackToTop`(맨 위로)·`SectionProgress`(구역 진행 점)·`ShareLink`(링크 공유), 오류 화면, `RestFonts`). 메인의 스크롤 연출은 CSS 스크롤 타임라인이라 JS가 없습니다. 인트로와 메인 사이의 이동은 루트 레이아웃의 `<ViewTransition>`(React 19.3)이 겹쳐 바꿉니다.
- 인트로의 3D 장면 코드(three.js, 약 187 kB)는 `import()`로 장면을 띄울 때만 받고, 모델은 HTML의 preload로 함께 받기 시작합니다. 흐름은 [시퀀스 다이어그램](sequence-diagrams.md)에 있습니다.
- Sentry(`@sentry/browser`)와 web-vitals는 화면을 그린 뒤 따로 받고, DSN이 없으면 Sentry 청크를 받지 않습니다(빌드에는 따로 떨어진 청크로 생김). Sentry는 `BrowserClient`를 직접 만들어 쓰는 통합만 넣습니다(1.11.3).

## 폴더 구조(Feature-Sliced Design)

Next의 `app/`과 겹치지 않게 층 이름을 바꿨습니다. `src/_app → _pages → shared`. `src/app`의 라우트 파일은 다시 내보내기만 합니다. `pnpm lint:fsd`(Steiger, `steiger.config.ts`)가 검사합니다.

- 인트로 장면은 `src/_pages/intro`: `config/phoenix.config.ts`(불사조 모델 설정 한 곳), `model/`(문구·타임라인·추종기), `lib/`(장면·셰이더), `lib/scene/`(부품). 비행은 `public/models/phoenix-flight*.glb`의 Blender 타임라인을 따릅니다.

## 동작 규칙

- 동작 줄이기에서는 WebGL 장면을 띄우지 않고, 정지 버튼으로 그리기를 멈출 수 있습니다. 모델을 받지 못하면 CSS 배경으로 바뀝니다.
- 인터넷과 `.env` 없이도 빌드·실행·주요 화면이 되어야 하며 오프라인 E2E가 이를 검사합니다.

## 주요 설계 결정

`docs/adr/`를 봅니다. 장면·스타일·검사의 세부는 `docs/DEVELOPMENT.md`, 토큰·테마·공용 컴포넌트는 `docs/DESIGN_SYSTEM.md`에 있습니다.
