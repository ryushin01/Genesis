import * as stylex from '@stylexjs/stylex';
import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { type ReactNode, ViewTransition } from 'react';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/shared/config';
import { documentStyles } from '../styles/document';
import '../styles/globals.css';
import { RestFonts } from './RestFonts';

/*
 * 라틴 글꼴(OFL)은 저장소의 파일을 씁니다. next/font/google은 빌드할 때 Google Fonts에서 받으므로
 * 네트워크가 없으면 빌드가 실패합니다. 파일은 Fontsource 패키지의 라틴 조각(라틴 글자만 담겨 한글은 다음 글꼴로 넘어감)이고 라이선스는 각 폴더의 OFL.txt입니다.
 */
// 메인(홍보 사이트) 영문·숫자: Forum(굵기 하나, 굵게 줄 곳은 font-synthesis로 가짜 굵게를 막음)
const sans = localFont({
  src: '../styles/fonts/forum/forum-latin-400-normal.woff2',
  weight: '400',
  style: 'normal',
  variable: '--font-sans-latin',
  display: 'swap',
});
const mono = localFont({
  src: '../styles/fonts/jetbrains-mono/jetbrains-mono-latin-wght-normal.woff2',
  weight: '100 800',
  style: 'normal',
  variable: '--font-mono-latin',
  display: 'swap',
  adjustFontFallback: false,
});
// 인트로 영문·숫자: Cormorant Unicase(400 제목·표제, 700 서사 문장)
const display = localFont({
  src: [
    { path: '../styles/fonts/cormorant-unicase/cormorant-unicase-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../styles/fonts/cormorant-unicase/cormorant-unicase-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-display-latin',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
});

/*
 * 공유 미리보기: 그림은 src/app/opengraph-image.jpg(인트로 첫 화면, pnpm og-image)를 Next가 붙입니다.
 * 페이지가 openGraph를 따로 정하면 이 값을 통째로 덮으므로, 페이지에서는 canonical만 정합니다.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'ko_KR',
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#8b0000' };

export function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning className={`${sans.variable} ${mono.variable} ${display.variable}`}>
      <body {...stylex.props(documentStyles.body)}>
        {/* 인트로와 메인을 오갈 때(next/link 이동은 트랜지션) 두 화면을 부드럽게 겹쳐 바꿉니다. 지원하지 않는 브라우저는 바로 바뀝니다. */}
        <ViewTransition>{children}</ViewTransition>
        {/* 한글 우아한 세리프(GenesisSerif): 화면 글자 파일은 globals.css와 함께 받고, 나머지 글자 조각은 페이지를 다 받은 뒤 붙임 */}
        <RestFonts href="/fonts/genesis-serif-rest.css" />
      </body>
    </html>
  );
}
