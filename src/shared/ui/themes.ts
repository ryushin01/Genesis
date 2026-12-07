// 색 테마. tokens.stylex.ts의 colors(기본: 흰 종이에 검은 글자)를 구역마다 다른 값으로 덮어씁니다.
// stylex.createTheme(변수 묶음, 새 값)은 CSS 클래스를 하나 만들고, 그 클래스가 붙은 요소와 그 자식들 안에서만 CSS 변수 값이 바뀝니다.
// 컴포넌트는 colors.background처럼 "이름"만 쓰므로, 테마를 붙이는 것만으로 같은 컴포넌트가 다른 색으로 그려집니다.
import * as stylex from '@stylexjs/stylex';
import { colors } from './tokens.stylex';

/** 검은 바탕에 흰 글자(메인의 구조·기록 구역, 메뉴, 본문 바로가기). 흐린 글자는 검은 바탕에서 명도 대비 4.5:1 이상인 밝은 회색입니다. */
export const invertedTheme = stylex.createTheme(colors, {
  primary: '#8b0000',
  background: '#000',
  foreground: '#fff',
  muted: '#b8b8b8',
});

/** 반전 구역 안에서 다시 흰 종이로 돌아오는 곳(구조 구역의 카드). */
export const paperTheme = stylex.createTheme(colors, {
  primary: '#8b0000',
  background: '#fff',
  foreground: '#000',
  muted: '#595959',
});

/** 인트로: 짙은 적색 바탕에 흰 글자. */
export const introTheme = stylex.createTheme(colors, {
  primary: '#8b0000',
  background: '#1a0002',
  foreground: '#fff',
  muted: '#b8b8b8',
});
