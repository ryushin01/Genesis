// 루트 레이아웃: 모든 화면을 감싸는 <html>·<body>와 글꼴, 공통 메타데이터.
// 서버 컴포넌트입니다. 화면을 옮겨 다녀도 이 틀은 다시 그려지지 않고 안쪽(children)만 바뀝니다.
import * as stylex from '@stylexjs/stylex';
import type { Metadata, Viewport } from 'next';
// next/font/local: 저장소의 글꼴 파일을 빌드에 넣고, @font-face와 CSS 변수를 만들어 줍니다. 글꼴이 늦게 떠도 화면이 밀리지 않게 대체 글꼴의 크기도 맞춥니다.
import localFont from 'next/font/local';
// ViewTransition: 화면이 바뀔 때 이전·다음 화면을 부드럽게 이어 주는 React 19.3 컴포넌트.
import { type ReactNode, ViewTransition } from 'react';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/shared/config';
import { documentStyles } from '../styles/document';
// CSS 파일은 import만 하면 Next가 <link>로 붙여 줍니다.
import '../styles/globals.css';
import { RestFonts } from './RestFonts';

/*
 * 영문·숫자 글꼴(모두 OFL 라이선스, 저장소 파일).
 * next/font/google을 쓰지 않는 까닭: 빌드할 때 Google Fonts에서 받으므로 인터넷이 없으면 빌드가 실패합니다(오프라인 원칙).
 * 파일은 Fontsource의 라틴 조각이라 영문·숫자만 들어 있고, 한글은 글꼴 목록의 다음 글꼴(우아한 세리프)로 넘어갑니다.
 *
 * variable: 이 글꼴을 가리키는 CSS 변수 이름. tokens.stylex.ts의 fonts가 var(--font-…)로 씁니다.
 * display: 'swap': 글꼴을 받는 동안 대체 글꼴로 먼저 보여 주고, 받으면 바꿉니다(글자가 안 보이는 시간 없음).
 *
 * 메인(홍보 사이트): Forum. 굵기가 하나뿐이라, 굵게 쓸 곳은 font-synthesis로 브라우저의 가짜 굵게를 막습니다.
 */
const sans = localFont({
  src: '../styles/fonts/forum/forum-latin-400-normal.woff2',
  weight: '400',
  style: 'normal',
  variable: '--font-sans-latin',
  display: 'swap',
});
// 기록·수치: JetBrains Mono(가변 글꼴, 굵기 100~800을 파일 하나로).
const mono = localFont({
  src: '../styles/fonts/jetbrains-mono/jetbrains-mono-latin-wght-normal.woff2',
  weight: '100 800',
  style: 'normal',
  variable: '--font-mono-latin',
  display: 'swap',
  adjustFontFallback: false,
});
// 인트로: Cormorant Unicase(400 제목·표제, 700 서사 문장). src에 배열을 주면 굵기별 파일을 한 글꼴로 묶습니다.
const display = localFont({
  src: [
    { path: '../styles/fonts/cormorant-unicase/cormorant-unicase-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../styles/fonts/cormorant-unicase/cormorant-unicase-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-display-latin',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
});

/**
 * 모든 화면의 기본 메타데이터. 화면마다 title·canonical만 덧붙입니다.
 * 공유 미리보기 그림은 src/app/opengraph-image.jpg를 Next가 알아서 붙입니다(pnpm og-image로 만듦).
 * 주의: 페이지가 openGraph를 따로 정하면 이 값을 통째로 덮으므로, 페이지에서는 canonical만 정합니다.
 */
export const metadata: Metadata = {
  // metadataBase: 상대 주소(/main)를 절대 주소로 바꿀 때 앞에 붙는 주소.
  metadataBase: new URL(SITE_URL),
  // template의 %s 자리에 화면의 제목이 들어갑니다. 예: '메인 | 프로젝트 제로'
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

/** 모바일 브라우저의 주소창 색(인트로의 적색). */
export const viewport: Viewport = { themeColor: '#8b0000' };

/** 모든 화면의 바깥 틀. children에 각 화면이 들어옵니다. */
export function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning className={`${sans.variable} ${mono.variable} ${display.variable}`}>
      <body {...stylex.props(documentStyles.body)}>
        {/* <ViewTransition>: 인트로와 메인을 오갈 때 두 화면을 겹쳐 가며 바꿉니다. next/link 이동은 "트랜지션"이라 자동으로 동작합니다. */}
        {/* 브라우저의 View Transitions API를 쓰며, 지원하지 않는 브라우저에서는 그냥 바로 바뀝니다(기능은 그대로). */}
        <ViewTransition>{children}</ViewTransition>
        {/* 한글 글꼴의 나머지 조각은 페이지를 다 받은 뒤 붙입니다(RestFonts.tsx). */}
        <RestFonts href="/fonts/genesis-serif-rest.css" />
      </body>
    </html>
  );
}
