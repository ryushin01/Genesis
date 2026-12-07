/*
 * 디자인 토큰: 색·글꼴·간격·글자 크기에 붙인 이름.
 *
 * 값을 직접 적는 대신(#8b0000, 12px) 이름으로 쓰면(colors.primary, space.gutter) 한곳만 고쳐도 전체가 바뀌고 오타도 줄어듭니다.
 * stylex.defineVars는 빌드할 때 CSS 변수(--이름: 값)로 바뀝니다.
 *
 * StyleX 규칙 두 가지
 * 1. 토큰 파일 이름은 .stylex.ts로 끝나야 합니다.
 * 2. 쓰는 쪽에서 이 파일을 바로 가져와야 합니다(shared/ui의 index로 다시 내보내면 빌드할 때 변수 이름을 알 수 없음).
 */
import * as stylex from '@stylexjs/stylex';

/*
 * 글꼴 목록(font-family)은 앞에서부터 차례로 시도합니다. 글자가 그 글꼴에 없으면 다음 글꼴로 넘어갑니다.
 * var(--font-*-latin): next/font/local이 <html>에 붙이는 저장소 영문 글꼴(RootLayout). 영문·숫자만 들어 있어 한글은 다음으로 넘어갑니다.
 * "GenesisSerif": 한글 우아한 세리프(globals.css). 그 뒤는 글꼴을 받지 못했을 때 쓰는 운영체제 글꼴입니다.
 */
const SANS = 'var(--font-sans-latin), "GenesisSerif", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", system-ui, sans-serif';

/** 글꼴. sans = 메인 본문(Forum), mono = 기록·수치(JetBrains Mono), display = 인트로(Cormorant Unicase). */
export const fonts = stylex.defineVars({
  sans: SANS,
  mono: 'var(--font-mono-latin), ui-monospace, "SF Mono", Menlo, Consolas, "D2Coding", "Apple SD Gothic Neo", "Malgun Gothic", monospace',
  display:
    'var(--font-display-latin), "GenesisSerif", Garamond, Baskerville, Georgia, "AppleMyungjo", "Noto Serif CJK KR", "Batang", serif',
});

/** 색. 기본은 흰 종이에 검은 글자이고, 반전·인트로 색은 themes.ts의 테마가 덮어씁니다. */
export const colors = stylex.defineVars({
  /** 인트로의 적색(#8B0000) */
  primary: '#8b0000',
  background: '#fff',
  foreground: '#000',
  /** 배경 위에서 4.5:1 이상인 흐린 글자 */
  muted: '#595959',
});

/** 간격과 크기. */
export const space = stylex.defineVars({
  /** 메인 편집 디자인의 기본 여백·간격 */
  gutter: '12px',
  /** 누르기 쉬운 최소 높이 */
  tap: '44px',
  tapLarge: '48px',
  /** 초점 외곽선 두께 */
  focusRing: '3px',
});

/** 작은 글자 크기. 큰 제목은 화면 너비에 따라 변하므로(clamp) 각 컴포넌트에 적습니다. */
export const fontSizes = stylex.defineVars({
  caption: '13px',
  label: '14px',
  body: '15px',
  ui: '16px',
});
