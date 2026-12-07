// Next의 라우트 파일. src/app 폴더의 파일 이름(layout, page, error…)이 곧 주소와 역할이 됩니다.
// 이 저장소는 FSD 구조라 실제 코드는 src/_app, src/_pages에 두고, 여기서는 "다시 내보내기"만 합니다.
// layout.tsx = 모든 화면을 감싸는 바깥 틀(<html>, <body>).
export { RootLayout as default, metadata, viewport } from '@/_app/layouts';
