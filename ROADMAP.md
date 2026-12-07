# 로드맵

현재 버전은 `package.json`의 `version`과 `CHANGELOG.md`를 따릅니다. 아래는 이 저장소의 문서에서 확인한 방향입니다.

## 완료한 것

- 1.0.0(2026-11-16): three.js WebGL 인트로(`/`)와 흑백 메인(`/main`), 404·오류 화면을 지금 내용 그대로 공개
- Storybook 디자인 시스템(`/storybook/`), 오프라인·접근성(axe)·시각 회귀·3D 성능 E2E
- 번들 크기·Lighthouse 예산, 검색·공유 메타(sitemap·robots·Open Graph)
- 1.4.0: 레퍼런스(사용자 허락)의 결정 불사조·비행 타임라인으로 인트로 장면 교체
- 1.4.5(2026-12-06): Vercel에서 Cloudflare Pages로 이전(정적 내보내기)
- 1.5.x(2026-12-07): React 19.3 최신 API로 정리(`<ViewTransition>`, `useEffectEvent`, ref 콜백 정리 함수), 소스 줄별 설명 주석, 문서 검수와 디자인 시스템 문서

## 예정

- 작품 내용은 지어내지 않습니다. 기록 보관소는 "기록 준비 중"이고 인트로 문구는 작품 요약에서 뽑은 초안이라, 작가 자료가 오면 `docs/development.md`의 "작품 내용 바꾸기"에 적힌 파일만 바꿉니다.
- Sentry DSN 연결(`NEXT_PUBLIC_SENTRY_DSN`, 사용자 할 일). 넣기 전에는 오류 수집 코드를 받지 않습니다.

## 결정을 기다리는 것

- `stylex.config.mjs`의 Babel 옵션에 `comments: false` 넣기: 주석이 청크 나누기에 영향을 주지 않게 합니다(개발 가이드 '주석'). 빌드 설정이라 사용자 결정이 필요합니다.
- 대표 주소를 `zero.ryushin0.co.kr`로 바꿀지: 지금은 두 주소가 같은 사이트를 내주고 canonical은 `genesis-ryushin01.pages.dev`입니다.

## 하지 않는 것

- 서버·DB·로그인: 정적 홍보 사이트로 유지합니다.
- 외부 글꼴 CDN·분석 스크립트·유료 API: 인터넷 없이도 빌드·실행·화면이 그대로여야 합니다.
- 참고 사이트의 문구·브랜드·소리 사용, 작품 내용 지어내기.
