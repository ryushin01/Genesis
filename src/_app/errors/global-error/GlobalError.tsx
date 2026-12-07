// 루트 레이아웃까지 실패했을 때의 마지막 오류 화면(src/app/global-error.tsx가 다시 내보냄).
// 레이아웃이 없으니 <html>부터 직접 그리고, 전역 CSS·글꼴·StyleX도 믿을 수 없어 인라인 스타일만 씁니다.
'use client';

import { SITE_NAME } from '@/shared/config';
import { useReportError } from '../useReportError';

/** 마지막 오류 화면. 메인의 흑백 디자인을 최소한의 인라인 스타일로 따릅니다. */
export function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useReportError(error);

  return (
    <html lang="ko">
      <body
        style={{
          margin: 0,
          minHeight: '100svh',
          display: 'grid',
          placeContent: 'center',
          justifyItems: 'center',
          gap: 24,
          padding: 20,
          background: '#fff',
          color: '#000',
          fontFamily: 'system-ui, sans-serif',
          textAlign: 'center',
          wordBreak: 'keep-all',
        }}
      >
        {/* React 19는 컴포넌트 어디에 적은 <title>이든 <head>로 옮겨 줍니다. */}
        <title>{`오류 | ${SITE_NAME}`}</title>
        <h1 style={{ margin: 0, fontSize: 'clamp(1.5rem, 3.6vw, 3rem)', fontWeight: 800, letterSpacing: '-0.04em' }}>
          화면을 그리지 못했습니다
        </h1>
        <p style={{ margin: 0, color: '#595959' }}>잠시 뒤 다시 시도해 주세요.</p>
        {/* type="button": 폼 안이 아니어도 적어 두는 습관. 적지 않으면 기본값이 submit입니다. */}
        <button
          type="button"
          onClick={retry}
          style={{
            minHeight: 44,
            padding: '0 24px',
            border: '1px solid currentcolor',
            background: 'transparent',
            color: 'inherit',
            font: 'inherit',
            cursor: 'pointer',
          }}
        >
          다시 시도
        </button>
        {/* 다시 시도해도 실패하면 메인 화면을 처음부터 다시 받습니다. minHeight 44는 누르기 쉬운 크기입니다. */}
        <a href="/main" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'inherit', textUnderlineOffset: 4 }}>
          메인으로 가기
        </a>
      </body>
    </html>
  );
}
