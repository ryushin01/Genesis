# ADR-001: Next.js 정적 페이지 + StyleX + three.js

## 1. 배경 및 문제 상황

소설 홍보 사이트는 서버 없이 빠르게 뜨고, 첫 화면에서 3D 인트로를 보여 줘야 합니다. 검색 노출·공유 미리보기와 오프라인 설치·검사도 되어야 합니다.

## 2. 검토한 대안

- 인트로를 영상으로 만드는 구조
- 런타임 CSS-in-JS(요청마다 스타일을 계산하는 방식)

## 3. 결정 사항

- Next.js App Router의 정적 페이지로 내고, 인트로는 three.js WebGL 장면으로 그립니다.
- 스타일은 빌드 때 CSS로 뽑는 StyleX를 씁니다.
- CSP는 nonce 없이 써서 페이지를 정적으로 유지합니다.
- 폴더는 Feature-Sliced Design(`_app → _pages → shared`)이고 Steiger로 검사합니다.

## 4. 선택 이유

- 정적 페이지라 호스팅 비용이 낮고 첫 화면이 빠릅니다. nonce를 쓰면 요청마다 페이지를 그려야 해서 정적 이점을 잃습니다.
- StyleX는 빌드 때 CSS로 추출되어 런타임 비용이 없습니다.

## 5. 트레이드오프 및 주의사항

- nonce 없는 CSP는 `'wasm-unsafe-eval'`(meshopt 디코더)과 `blob:`(glTF 텍스처)을 허용해야 장면이 뜹니다.
- WebGL은 GPU 없이 그리면 느려서 E2E를 작업자 1개로 돌립니다. 동작 줄이기·모델 실패 때를 위한 CSS 대체 배경이 필요합니다.

## 6. 이후 변경

- 2026-12-06(1.4.5): Vercel 팀이 일시 중지되어 호스팅을 Cloudflare Pages로 옮기며 정적 내보내기(`output: 'export'`, 결과 `out/`)로 바꿨습니다. 보안 헤더는 `next.config.ts`의 `headers()`에서 `public/_headers`로 옮겼습니다. 결정 자체(정적 페이지 + StyleX + three.js, nonce 없는 CSP)는 그대로입니다.
- 2026-12-07(1.5.0): 인트로와 메인 사이의 이동에 React 19.3의 `<ViewTransition>`을 씁니다(설정 없음, 지원하지 않는 브라우저는 바로 바뀜).
