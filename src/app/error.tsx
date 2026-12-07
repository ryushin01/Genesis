// 화면을 그리다 오류가 났을 때 Next가 대신 보여 주는 화면(오류 경계).
// 오류 경계는 브라우저에서 다시 시도해야 하므로 반드시 클라이언트 컴포넌트('use client')여야 합니다.
'use client';

export { ErrorPage as default } from '@/_app/errors/error-page';
