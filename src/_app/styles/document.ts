// <body>에 붙이는 스타일. 실제 사이트(RootLayout)와 Storybook 미리보기가 같은 바탕색·글꼴로 보이도록 한 파일에 둡니다.
import * as stylex from '@stylexjs/stylex';
import { colors, fonts } from '@/shared/ui/tokens.stylex';

/** 문서 바탕. 색은 토큰이라 테마(themes.ts)가 붙은 구역에서는 자동으로 바뀝니다. */
export const documentStyles = stylex.create({
  body: {
    backgroundColor: colors.background,
    color: colors.foreground,
    fontFamily: fonts.sans,
    // 한국어는 단어 중간에서 줄이 바뀌면 읽기 어려워, 띄어쓰기 단위로만 줄을 바꿉니다.
    wordBreak: 'keep-all',
  },
});
