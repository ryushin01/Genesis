/*
 * 메인 화면(/main): 흑백 편집 디자인의 작품 소개.
 *
 * 'use client'가 없는 서버 컴포넌트입니다. 빌드할 때 HTML로 만들어지고 이 파일의 코드는 브라우저로 가지 않습니다.
 * 움직임은 모두 CSS "스크롤 연동 애니메이션"으로 만듭니다. 자바스크립트로 스크롤을 듣지 않으므로
 * 메인 스레드가 바빠도 끊기지 않고, JS가 꺼져 있어도 내용이 모두 보입니다.
 *
 * 원칙: 기본은 정지 화면입니다. 브라우저가 스크롤 타임라인을 지원하고(@supports) 사용자가 동작 줄이기를 켜지 않았을 때만
 * (prefers-reduced-motion: no-preference) 움직입니다. 글자는 색·투명도를 바꾸지 않고 흐림만 걷어 내므로 명도 대비는 그대로입니다.
 */
import * as stylex from '@stylexjs/stylex';
import type { Metadata } from 'next';
import Link from 'next/link';
// Fragment: 화면에 요소를 더하지 않고 여러 자식을 묶습니다. <>…</>와 같지만 key를 줄 수 있습니다.
import { Fragment } from 'react';
import { BackToTop } from './BackToTop';
import { SectionProgress } from './SectionProgress';
import { ShareLink } from './ShareLink';
import { SiteMenu } from './SiteMenu';
import { SHOW_ARCHIVE, SITE_DESCRIPTION } from '@/shared/config';
import { invertedTheme, paperTheme, VisuallyHidden } from '@/shared/ui';
import { colors, fonts, fontSizes, space } from '@/shared/ui/tokens.stylex';

// 동작 줄이기를 "켜지 않은" 사용자에게만 맞는 미디어 쿼리와, 좁은 화면(휴대폰) 기준.
const NO_PREFERENCE = '@media (prefers-reduced-motion: no-preference)';
const NARROW = '@media (max-width: 720px)';
/**
 * 값을 "지원하는 브라우저 + 동작 줄이기 꺼짐"일 때만 적용되게 감쌉니다. 익명 타임라인(scroll(), view())용.
 * <T,>는 제네릭입니다. 어떤 타입의 값을 넣든 그 타입 그대로 돌려준다는 뜻이고, 쉼표는 TSX에서 JSX 태그와 헷갈리지 않게 붙입니다.
 * default: null은 "조건에 맞지 않으면 이 속성을 아예 지정하지 않는다"는 뜻입니다.
 */
const scrollMotion = <T,>(value: T) => ({
  default: null,
  [NO_PREFERENCE]: { '@supports (animation-timeline: scroll())': value },
});
/** 위와 같되 이름 붙은 뷰 타임라인(--hero 등)을 쓰는 연출용. @supports 조건이 view()입니다. */
const viewMotion = <T,>(value: T) => ({
  default: null,
  '@supports (animation-timeline: view())': { [NO_PREFERENCE]: value },
});

/**
 * 스크롤에 묶인 애니메이션 한 벌(속성 다섯 개)을 만드는 함수. 스타일 안에서 ...scrollLinked(…)로 펼쳐 씁니다.
 * - animationTimeline: 시간이 아니라 "스크롤 위치"가 진행을 정하게 합니다.
 * - animationRange: 타임라인의 어느 구간에서 0% → 100%가 될지.
 * - linear: 스크롤한 만큼 그대로 움직이게.  - both: 구간 밖에서도 처음·끝 모양을 유지.
 */
const scrollLinked = (name: string, timeline: string, range: string) => ({
  animationName: scrollMotion(name),
  animationTimingFunction: scrollMotion('linear'),
  animationFillMode: scrollMotion('both'),
  animationTimeline: scrollMotion(timeline),
  animationRange: scrollMotion(range),
});
/** 같은 한 벌을 이름 붙은 뷰 타임라인 조건(viewMotion)으로 만듭니다. */
const viewLinked = (name: string, timeline: string, range: string) => ({
  animationName: viewMotion(name),
  animationTimingFunction: viewMotion('linear'),
  animationFillMode: viewMotion('both'),
  animationTimeline: viewMotion(timeline),
  animationRange: viewMotion(range),
});

// 아래는 @keyframes들입니다. from(처음)이나 to(끝) 한쪽만 적으면 나머지는 요소의 원래 스타일입니다.
const converge = stylex.keyframes({
  to: { gap: 0, width: '44%' },
});

// 아래에서 올라오며 나타남(서사 문장, 기록 칸).
const rise = stylex.keyframes({
  from: { opacity: 0, transform: 'translateY(36px)' },
});

// 첫 화면 제목이 스크롤과 함께 자간이 벌어지고 작아지며 흐려져 멀어짐.
const heroDriftAway = stylex.keyframes({
  to: {
    letterSpacing: '0.18em',
    transform: 'translateY(-12svh) scale(0.92)',
    filter: 'blur(6px)',
  },
});

// 첫 화면 뒤의 원들이 돌며 커짐.
const ringsOpen = stylex.keyframes({
  to: { transform: 'translate(-50%, -50%) rotate(40deg) scale(1.6)' },
});

// 단어가 흐릿한 상태에서 또렷해짐.
const wordFocus = stylex.keyframes({
  from: { filter: 'blur(10px)', transform: 'translateY(0.35em)' },
  to: { filter: 'blur(0)', transform: 'none' },
});

// 선화의 선이 그려짐. stroke-dashoffset을 선 길이(1)에서 0으로 줄이면 선이 처음부터 끝까지 그어지는 것처럼 보입니다.
const artDraw = stylex.keyframes({
  from: { strokeDashoffset: 1 },
  to: { strokeDashoffset: 0 },
});

// 카드가 아래에서 떠오르며 커짐.
const cardRise = stylex.keyframes({
  from: { transform: 'translateY(12svh) scale(0.9)' },
  to: { transform: 'none' },
});

// 여러 스타일이 함께 쓰는 "고정폭 작은 라벨" 묶음. 스타일 안에서 ...monoLabel로 펼쳐 씁니다.
const monoLabel = {
  fontFamily: fonts.mono,
  fontSize: fontSizes.label,
  fontWeight: 700,
};

/** 기록 칸 모서리 선 한 토막. 같은 색에서 같은 색으로 가는 그러데이션은 단색 이미지가 되어, 크기와 위치를 정해 선처럼 쓸 수 있습니다. */
const CORNER_LINE = `linear-gradient(${colors.foreground}, ${colors.foreground})`;

/** 구역 위의 1px 선(글자색). border: 1px solid … 한 줄 대신 세 속성으로 나눠 적는 것은 StyleX의 규칙입니다(줄임 속성을 풀어 씀). */
const hairlineTop = {
  borderTopWidth: '1px',
  borderTopStyle: 'solid',
  borderTopColor: colors.foreground,
};

const styles = stylex.create({
  // 본문 바로가기 링크. 평소에는 화면 위로 숨겨 두고(translateY(-200%)) Tab으로 초점이 오면 나타납니다.
  // 키보드 사용자가 매번 메뉴를 지나지 않고 본문으로 건너뛸 수 있게 하는 접근성 필수 요소입니다.
  skip: {
    position: 'fixed',
    top: '8px',
    left: '8px',
    zIndex: 30,
    padding: '12px 18px',
    backgroundColor: colors.background,
    color: colors.foreground,
    transform: { default: 'translateY(-200%)', ':focus': 'none' },
    outline: { default: null, ':focus': `${space.focusRing} solid ${colors.foreground}` },
    outlineOffset: { default: null, ':focus': '-5px' },
  },
  // 본문. 바로가기로 초점을 받을 때는 테두리를 그리지 않습니다(읽는 영역 전체에 테두리가 생기면 어색함).
  main: {
    // clip: 넘치는 것을 잘라 내되 스크롤 영역은 만들지 않습니다(hidden은 sticky와 스크롤 타임라인을 방해할 수 있음).
    overflow: 'clip',
    outline: { default: null, ':focus': 'none' },
  },
  // 메뉴·구역 진행 점으로 옮겨 온 구역은 초점만 받고 테두리는 그리지 않습니다(다음 Tab이 그 구역부터 이어지게 하려는 초점).
  sectionFocus: {
    outline: { default: null, ':focus': 'none' },
  },
  // 첫 화면.
  hero: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    minHeight: '100svh',
    padding: `24px ${space.gutter} 96px`,
    // view-timeline: "이 요소가 화면을 지나가는 과정"에 --hero라는 이름을 붙입니다. 아래 요소들이 이 이름으로 애니메이션을 묶습니다.
    viewTimeline: viewMotion('--hero block'),
  },
  // 첫 화면 뒤의 동심원(SVG). 화면보다 크게 그려 가운데에 둡니다.
  heroRings: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 'max(110vw, 110vh)',
    transform: 'translate(-50%, -50%)',
    fill: 'none',
    stroke: colors.foreground,
    strokeOpacity: 0.14,
    strokeWidth: 1,
    pointerEvents: 'none',
    // exit 0%~100%: 첫 화면이 위로 빠져나가는 동안 진행합니다.
    ...viewLinked(ringsOpen, '--hero', 'exit 0% exit 100%'),
  },
  heroTitle: {
    position: 'relative',
    fontWeight: 900,
    lineHeight: 1,
  },
  // 제목 글자 묶음. 스크롤하면 멀어집니다.
  heroLetters: {
    display: viewMotion('block'),
    ...viewLinked(heroDriftAway, '--hero', 'exit 0% exit 90%'),
  },
  // 제목의 한 줄. 글자들을 양 끝까지 벌려 놓습니다(space-between).
  row: {
    display: 'flex',
    justifyContent: 'space-between',
    marginInline: 'auto',
  },
  // 벌어진 글자들이 스크롤과 함께 가운데로 모입니다. scroll(root): 문서 전체의 스크롤을 타임라인으로 씁니다.
  converge: {
    ...scrollLinked(converge, 'scroll(root)', '0 90vh'),
  },
  rowLarge: {
    fontSize: 'clamp(3.2rem, 13vw, 13rem)',
  },
  rowMedium: {
    width: '62%',
    marginTop: '0.42em',
    fontSize: 'clamp(2rem, 6.4vw, 6.4rem)',
  },
  rowSmall: {
    justifyContent: 'center',
    marginTop: '1.1em',
    fontSize: 'clamp(1.4rem, 2.6vw, 2.6rem)',
  },
  // 제목 아래의 눈금 줄(3 − MYTH …).
  axis: {
    position: 'relative',
    display: 'flex',
    justifyContent: 'space-between',
    gap: space.gutter,
    marginTop: 'clamp(32px, 7vh, 72px)',
    paddingTop: '10px',
    ...hairlineTop,
    fontFamily: fonts.mono,
    fontSize: '12px',
    color: colors.muted,
  },
  // 좁은 화면에서는 처음과 끝 눈금만 남깁니다.
  axisMiddle: {
    display: { default: null, [NARROW]: 'none' },
  },
  // 서사 구역. 움직일 때는 높이를 화면 세 개(300svh)로 늘리고, 안의 무대를 화면에 붙여(sticky) 단어가 차례로 또렷해지게 합니다.
  prologue: {
    position: 'relative',
    height: viewMotion('300svh'),
    viewTimeline: viewMotion('--prologue block'),
  },
  // 서사 구역의 무대(화면에 붙는 부분).
  prologueStage: {
    display: 'grid',
    placeContent: 'center',
    justifyItems: 'center',
    gap: '32px',
    minHeight: '100svh',
    padding: '96px clamp(20px, 7vw, 120px)',
    textAlign: 'center',
    position: viewMotion('sticky'),
    top: viewMotion(0),
  },
  label: monoLabel,
  // 서사 문장. 한글은 우아한 세리프, 문장에 영문이 섞이면 Forum으로 그려집니다.
  statement: {
    maxWidth: '21em',
    fontFamily: fonts.sans,
    fontSynthesisWeight: 'none',
    fontSize: 'clamp(2.1rem, 5.4vw, 5.25rem)',
    fontWeight: 800,
    lineHeight: 1.14,
    letterSpacing: '-0.05em',
  },
  // 화면에 들어오며 떠오릅니다(서사 문장, 기록 칸). view(): 이 요소 자신이 화면을 지나가는 과정을 타임라인으로 씁니다.
  rise: {
    ...scrollLinked(rise, 'view()', 'entry 0% entry 55%'),
  },
  // 단어 하나의 스타일(동적 스타일). 단어의 순번(--w)과 전체 단어 수(--n)를 CSS 변수로 넘깁니다.
  // animationRange의 calc(var(--w) / var(--n) * 80%)가 "순번이 뒤일수록 늦게 시작"하게 해, 단어가 차례로 또렷해집니다.
  word: (order: number, total: number) => ({
    '--w': order,
    '--n': total,
    display: viewMotion('inline-block'),
    ...viewLinked(wordFocus, '--prologue', 'contain calc(var(--w) / var(--n) * 80%) contain calc(var(--w) / var(--n) * 80% + 14%)'),
  }),
  // 구절 사이의 기호(⦾, ✕). 간격은 앞뒤의 공백 글자가 만듭니다.
  glyph: {
    display: 'inline-block',
    marginInline: 0,
    fontWeight: 400,
  },
  // 세 개의 흐름 구역(검은 바탕).
  structure: {
    backgroundColor: colors.background,
    color: colors.foreground,
  },
  structureTitle: {
    padding: `clamp(80px, 16vh, 160px) ${space.gutter} 24px`,
    fontSize: 'clamp(3rem, 11vw, 11rem)',
    fontWeight: 900,
    letterSpacing: '-0.05em',
    lineHeight: 1,
    textAlign: 'center',
  },
  // 흐름 하나(카드 한 장). 화면에 붙어(sticky) 있어 다음 카드가 위로 덮으며 올라옵니다.
  // 가로 3칸(표시 | 카드 | 번호)이고, 좁은 화면에서는 2칸 2줄로 바꿉니다.
  arc: {
    position: 'sticky',
    top: 0,
    display: 'grid',
    gridTemplateColumns: {
      default: 'minmax(0, 1fr) minmax(0, 520px) minmax(0, 1fr)',
      [NARROW]: 'minmax(0, 1fr) auto',
    },
    gridTemplateRows: { default: null, [NARROW]: 'auto 1fr' },
    alignItems: 'center',
    gap: space.gutter,
    height: '100svh',
    padding: `24px ${space.gutter} 84px`,
    backgroundColor: colors.background,
    viewTimeline: viewMotion('--arc block'),
  },
  arcMark: {
    ...monoLabel,
    gridArea: { default: null, [NARROW]: '1 / 1' },
  },
  arcNumeral: {
    ...monoLabel,
    textAlign: 'right',
    gridArea: { default: null, [NARROW]: '1 / 2' },
  },
  // 카드. 검은 구역 안의 흰 종이입니다(JSX에서 paperTheme을 붙임).
  card: {
    display: 'grid',
    gap: space.gutter,
    padding: space.gutter,
    backgroundColor: colors.background,
    color: colors.foreground,
    gridArea: { default: null, [NARROW]: '2 / 1 / 3 / 3' },
    alignSelf: { default: null, [NARROW]: 'center' },
    ...viewLinked(cardRise, '--arc', 'entry 0% entry 100%'),
  },
  // 카드 위쪽의 선화 자리(다시 검은 바탕).
  cardArt: {
    display: 'grid',
    placeItems: 'center',
    padding: 'clamp(12px, 3svh, 32px)',
    backgroundColor: colors.background,
    color: colors.foreground,
  },
  cardArtSvg: {
    display: 'block',
    width: 'min(100%, 25svh)',
    fill: 'none',
    stroke: 'currentcolor',
    strokeWidth: 1,
  },
  // 선화의 선 하나하나. 선 길이를 1로 맞춰 두고(pathLength={1}) 점선 간격(strokeDasharray)도 1로 두면, 위의 artDraw가 선을 그려 냅니다.
  cardArtStroke: {
    strokeDasharray: viewMotion(1),
    ...viewLinked(artDraw, '--arc', 'entry 40% entry 100%'),
  },
  cardBody: {
    padding: '8px 4px 12px',
  },
  cardTitle: {
    fontSize: 'clamp(3rem, 7vw, 5.25rem)',
    fontWeight: 900,
    letterSpacing: '-0.05em',
    lineHeight: 1.05,
  },
  cardLatin: {
    ...monoLabel,
    textTransform: 'uppercase',
  },
  cardNote: {
    marginTop: space.gutter,
    fontFamily: fonts.mono,
    fontSize: fontSizes.body,
    lineHeight: 1.55,
    color: colors.muted,
  },
  // 기록 보관소 구역.
  archive: {
    position: 'relative',
    zIndex: 1,
    padding: `clamp(96px, 18vh, 180px) ${space.gutter}`,
    backgroundColor: colors.background,
    color: colors.foreground,
    ...hairlineTop,
  },
  archiveEyebrow: {
    ...monoLabel,
    textTransform: 'uppercase',
  },
  archiveTitle: {
    marginTop: '8px',
    fontSize: 'clamp(3rem, 11vw, 11rem)',
    fontWeight: 900,
    letterSpacing: '-0.05em',
    lineHeight: 1,
  },
  archiveGrid: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(4, minmax(0, 1fr))',
      [NARROW]: 'repeat(2, minmax(0, 1fr))',
    },
    gap: space.gutter,
    marginTop: 'clamp(40px, 8vh, 80px)',
  },
  // 네 모서리에만 선을 그린 빈 칸. 배경 이미지 8장(모서리마다 가로선·세로선)을 겹쳐 그립니다.
  // 테두리(border)로는 모서리만 그릴 수 없어서 쓰는 방법입니다. --corner가 선 한 토막의 길이입니다.
  slot: {
    '--corner': '18px',
    display: 'flex',
    flexDirection: 'column',
    aspectRatio: 1,
    padding: { default: '20px', [NARROW]: '14px' },
    backgroundImage: `${CORNER_LINE}, ${CORNER_LINE}, ${CORNER_LINE}, ${CORNER_LINE}, ${CORNER_LINE}, ${CORNER_LINE}, ${CORNER_LINE}, ${CORNER_LINE}`,
    backgroundPosition: '0 0, 0 0, 100% 0, 100% 0, 0 100%, 0 100%, 100% 100%, 100% 100%',
    backgroundSize:
      'var(--corner) 1px, 1px var(--corner), var(--corner) 1px, 1px var(--corner), var(--corner) 1px, 1px var(--corner), var(--corner) 1px, 1px var(--corner)',
    backgroundRepeat: 'no-repeat',
  },
  slotTitle: {
    fontSize: 'clamp(1.75rem, 3.4vw, 3.25rem)',
    fontWeight: 900,
    letterSpacing: '-0.04em',
  },
  slotMeta: {
    fontFamily: fonts.mono,
    fontSize: fontSizes.caption,
    color: colors.muted,
  },
  // margin-top: auto는 세로 flex에서 남는 공간을 모두 차지해, "기록 준비 중"을 칸의 맨 아래로 밉니다.
  slotStatus: {
    marginTop: 'auto',
  },
  // 맺음 구역(큰 0과 인트로로 돌아가는 링크).
  closing: {
    position: 'relative',
    zIndex: 1,
    display: 'grid',
    justifyItems: 'center',
    gap: '24px',
    padding: 'clamp(80px, 14vh, 140px) 20px',
    backgroundColor: colors.background,
    textAlign: 'center',
  },
  closingZero: {
    fontSize: 'clamp(10rem, 36vw, 32rem)',
    fontWeight: 900,
    lineHeight: 0.85,
  },
  closingLine: {
    fontSize: 'clamp(1.5rem, 3.6vw, 3rem)',
    fontWeight: 800,
    letterSpacing: '-0.04em',
  },
  closingLink: {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: space.tap,
    fontFamily: fonts.mono,
    fontSize: fontSizes.body,
    textUnderlineOffset: '4px',
    outline: { default: null, ':focus-visible': `${space.focusRing} solid ${colors.foreground}` },
    outlineOffset: { default: null, ':focus-visible': '3px' },
  },
  // 링크·공유 단추 줄. 상태 칸(ShareLink 안)은 flex-basis 100%로 그 아래 줄에 놓입니다.
  closingActions: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    columnGap: '28px',
    rowGap: '12px',
  },
  // 바닥글.
  footer: {
    position: 'relative',
    zIndex: 1,
    padding: `16px ${space.gutter} 84px`,
    backgroundColor: colors.background,
    ...hairlineTop,
    fontFamily: fonts.mono,
    textAlign: 'center',
  },
});

// 이 화면의 <title>(틀과 합쳐져 "메인 | 프로젝트 제로")과 설명, 대표 주소(canonical).
export const metadata: Metadata = {
  title: '메인',
  description: SITE_DESCRIPTION,
  alternates: { canonical: '/main' },
};

// 첫 화면 제목의 세 줄(글자, 붙일 스타일). 같은 모양의 JSX를 세 번 적지 않으려고 데이터로 둡니다.
const LETTER_ROWS = [
  { word: 'project', style: [styles.converge, styles.rowLarge] },
  { word: 'zero', style: [styles.converge, styles.rowMedium] },
  { word: '0', style: styles.rowSmall },
];

/** 선화의 선마다 붙일 속성(className). 여러 번 쓰므로 한 번만 계산해 둡니다. */
const stroke = stylex.props(styles.cardArtStroke);

// 세 개의 흐름(신화 → 우주 → 전쟁)의 내용과 선화. art는 SVG 도형 JSX입니다(JSX도 값이라 객체에 담을 수 있음).
const ARCS = [
  {
    mark: '∙',
    numeral: 'I',
    title: '신화',
    latin: 'Myth',
    note: '다양한 신화관이 하나의 이야기로 얽힙니다.',
    art: (
      <>
        <circle {...stroke} pathLength={1} cx="74" cy="84" r="46" />
        <circle {...stroke} pathLength={1} cx="126" cy="84" r="46" />
        <circle {...stroke} pathLength={1} cx="100" cy="128" r="46" />
      </>
    ),
  },
  {
    mark: '∙∙',
    numeral: 'II',
    title: '우주',
    latin: 'Cosmos',
    note: '이야기의 무대가 우주적 규모로 확대됩니다.',
    art: (
      <>
        <circle {...stroke} pathLength={1} cx="100" cy="100" r="14" />
        <ellipse {...stroke} pathLength={1} cx="100" cy="100" rx="84" ry="28" transform="rotate(-24 100 100)" />
        <ellipse {...stroke} pathLength={1} cx="100" cy="100" rx="56" ry="74" transform="rotate(32 100 100)" />
        <circle {...stroke} cx="168" cy="72" r="4" fill="currentColor" />
      </>
    ),
  },
  {
    mark: '∙∙∙',
    numeral: 'III',
    title: '전쟁',
    latin: 'War',
    note: '거대한 서사는 전쟁으로 이어집니다.',
    art: (
      <>
        <path {...stroke} pathLength={1} d="M16 32 100 100M184 32 100 100M16 168 100 100M184 168 100 100M100 12v176M12 100h176" />
        <circle {...stroke} pathLength={1} cx="100" cy="100" r="30" />
      </>
    ),
  },
];

/** 서사 문장을 구절과 기호로 나눈 것. 스크롤에 따라 단어가 하나씩 또렷해집니다. */
const STATEMENT = ['다양한 신화관이 얽히고', '⦾', '우주적 규모로 확대되어', '✕', '전쟁까지 이어지는 대서사시.'];

// 기호인지 빠르게 확인하려고 Set에 담습니다.
const GLYPHS = new Set(['⦾', '✕']);

/**
 * 구절을 단어로 쪼개고(flatMap: 쪼갠 배열들을 한 줄로 폄), 단어마다 전체에서의 순번과 총 개수를 붙입니다.
 * map의 세 번째 인수(all)는 배열 전체라서 all.length가 총 개수입니다.
 */
const STATEMENT_WORDS = STATEMENT.flatMap((part) =>
  GLYPHS.has(part) ? [{ glyph: true, text: part }] : part.split(' ').map((text) => ({ glyph: false, text })),
).map((word, order, all) => ({ ...word, order, total: all.length }));

// 기록 보관소의 칸. 작품 자료가 오기 전이라 제목만 있고 내용은 "기록 준비 중"입니다(지어내지 않음).
const ARCHIVE = [
  { title: '세계관', latin: 'World' },
  { title: '인물', latin: 'Characters' },
  { title: '세력', latin: 'Factions' },
  { title: '연대기', latin: 'Chronicle' },
];

/** 메인 화면. */
export function MainPage() {
  return (
    <>
      {/* 본문 바로가기: 문서의 첫 번째 초점 대상입니다. href="#content"가 아래 <main id="content">로 보냅니다. */}
      <a href="#content" {...stylex.props(invertedTheme, styles.skip)}>
        본문 바로가기
      </a>
      <SiteMenu />
      {/* 맨 위로 버튼(#101). 메뉴와 같이 화면에 고정되는 조작이라 메뉴 바로 뒤 초점 순서에 둡니다. 맨 위에서는 그리지 않습니다. */}
      <BackToTop />
      {/* 구역 진행 점(#107). 화면 위 가운데에 고정되며, 초점 순서는 메뉴·맨 위로 다음이고 본문보다 앞입니다. */}
      <SectionProgress />

      {/* tabIndex={-1}: Tab 순서에는 넣지 않되 스크립트·링크로는 초점을 받을 수 있게 합니다(바로가기 링크의 도착점). */}
      <main id="content" tabIndex={-1} {...stylex.props(styles.main)}>
        {/* id="opening"·tabIndex={-1}: 구역 진행의 '처음' 점이 데려와 초점을 두는 곳(#107). */}
        <section id="opening" tabIndex={-1} {...stylex.props(styles.hero, styles.sectionFocus)}>
          {/* 꾸밈 그림이라 낭독기에 숨깁니다. */}
          <svg {...stylex.props(styles.heroRings)} viewBox="0 0 1000 1000" aria-hidden="true">
            <circle cx="500" cy="500" r="490" />
            <circle cx="500" cy="500" r="470" />
            <circle cx="500" cy="500" r="300" />
          </svg>
          <h1 {...stylex.props(styles.heroTitle)}>
            {/* 화면의 제목은 글자를 한 자씩 흩어 놓은 장식이라 낭독기가 "p, r, o, j…"로 읽습니다. */}
            {/* 그래서 읽을 이름("프로젝트 제로")을 보이지 않게 따로 두고, 장식 글자는 aria-hidden으로 숨깁니다. */}
            <VisuallyHidden>프로젝트 제로</VisuallyHidden>
            <span aria-hidden="true" {...stylex.props(styles.heroLetters)}>
              {LETTER_ROWS.map((row) => (
                <span key={row.word} {...stylex.props(styles.row, row.style)}>
                  {/* 글자를 한 자씩 <span>으로 나눕니다. 같은 글자가 여러 번 나올 수 있어 key에 순번을 함께 씁니다. */}
                  {row.word.split('').map((letter, index) => (
                    <span key={`${letter}-${index}`}>{letter}</span>
                  ))}
                </span>
              ))}
            </span>
          </h1>
          <div {...stylex.props(styles.axis)} aria-hidden="true">
            <span>3 − MYTH</span>
            <span {...stylex.props(styles.axisMiddle)}>2 − COSMOS</span>
            <span {...stylex.props(styles.axisMiddle)}>1 − WAR</span>
            <span>0</span>
          </div>
        </section>

        {/* id="prologue": 메뉴의 #prologue 링크가 오는 곳. aria-labelledby: 이 구역의 이름은 아래 <h2>라고 낭독기에 알립니다. */}
        <section id="prologue" tabIndex={-1} {...stylex.props(styles.prologue, styles.sectionFocus)} aria-labelledby="prologue-title">
          <div {...stylex.props(styles.prologueStage)}>
            <h2 id="prologue-title" {...stylex.props(styles.label)}>
              서사
            </h2>
            <p {...stylex.props(styles.statement, styles.rise)}>
              {STATEMENT_WORDS.map((word) => {
                const order = styles.word(word.order, word.total);
                // 기호(⦾, ✕)는 낭독기에 숨기지만, 기호를 건너뛰고 읽어도 구절 사이가 띄어지도록 기호 앞뒤에도 공백 글자를 둡니다.
                // `조건 && 값`: 조건이 참일 때만 그립니다(첫 단어 앞에는 공백을 넣지 않음).
                return (
                  <Fragment key={word.order}>
                    {word.order > 0 && ' '}
                    {word.glyph ? (
                      <span {...stylex.props(order, styles.glyph)} aria-hidden="true">
                        {word.text}
                      </span>
                    ) : (
                      <span {...stylex.props(order)}>{word.text}</span>
                    )}
                  </Fragment>
                );
              })}
            </p>
          </div>
        </section>

        {/* 세 개의 흐름. 검은 바탕 구역이라 반전 테마를 붙입니다. */}
        <section
          id="structure"
          tabIndex={-1}
          {...stylex.props(invertedTheme, styles.structure, styles.sectionFocus)}
          aria-labelledby="structure-title"
        >
          <h2 id="structure-title" {...stylex.props(styles.structureTitle)}>
            세 개의 흐름
          </h2>
          {/* 순서가 있는 이야기(I → II → III)라 <ol>입니다. */}
          <ol>
            {ARCS.map((arc) => (
              <li key={arc.numeral} {...stylex.props(styles.arc)}>
                <p {...stylex.props(styles.arcMark)} aria-hidden="true">
                  {arc.mark} <span lang="en">{arc.latin}</span>
                </p>
                {/* <article>: 따로 떼어도 뜻이 통하는 한 덩어리(카드). 흰 종이 테마로 되돌립니다. */}
                <article {...stylex.props(paperTheme, styles.card)}>
                  <div {...stylex.props(invertedTheme, styles.cardArt)}>
                    <svg viewBox="0 0 200 200" aria-hidden="true" {...stylex.props(styles.cardArtSvg)}>
                      {arc.art}
                    </svg>
                  </div>
                  <div {...stylex.props(styles.cardBody)}>
                    <h3 {...stylex.props(styles.cardTitle)}>{arc.title}</h3>
                    <p {...stylex.props(styles.cardLatin)} lang="en">
                      {arc.latin}
                    </p>
                    <p {...stylex.props(styles.cardNote)}>{arc.note}</p>
                  </div>
                </article>
                <p {...stylex.props(styles.arcNumeral)} aria-hidden="true">
                  {arc.numeral}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* 기록 보관소. 콘텐츠가 완성될 때까지 숨깁니다(shared/config의 SHOW_ARCHIVE). */}
        {SHOW_ARCHIVE ? (
          <section
            id="archive"
            tabIndex={-1}
            {...stylex.props(invertedTheme, styles.archive, styles.sectionFocus)}
            aria-labelledby="archive-title"
          >
            <p {...stylex.props(styles.archiveEyebrow)} lang="en">
              The Archive
            </p>
            <h2 id="archive-title" {...stylex.props(styles.archiveTitle)}>
              기록 보관소
            </h2>
            <ul {...stylex.props(styles.archiveGrid)}>
              {ARCHIVE.map((item) => (
                <li key={item.title} {...stylex.props(styles.slot, styles.rise)}>
                  <h3 {...stylex.props(styles.slotTitle)}>{item.title}</h3>
                  <p {...stylex.props(styles.slotMeta)} lang="en">
                    {item.latin}
                  </p>
                  <p {...stylex.props(styles.slotMeta, styles.slotStatus)}>기록 준비 중</p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* 맺음. 큰 0은 꾸밈이라 숨기고, 문장이 뜻을 전합니다. */}
        {/* id="closing"·tabIndex={-1}: 구역 진행의 '맺음' 점이 데려와 초점을 두는 곳(#107). */}
        <section id="closing" tabIndex={-1} {...stylex.props(styles.closing, styles.sectionFocus)}>
          <p {...stylex.props(styles.closingZero)} aria-hidden="true">
            0
          </p>
          <p {...stylex.props(styles.closingLine)}>모든 것은 제로에서 시작된다.</p>
          {/* 인트로로 돌아가는 링크와 '링크 공유' 단추를 한 줄에 두고, 좁으면 줄바꿈합니다(#110 디자인 A안). */}
          <div {...stylex.props(styles.closingActions)}>
            {/* 영문 문구라 lang="en"으로 낭독기가 영어로 읽게 합니다(#105). */}
            <Link href="/" lang="en" {...stylex.props(styles.closingLink)}>
              Return to Intro
            </Link>
            <ShareLink />
          </div>
        </section>
      </main>

      <footer {...stylex.props(styles.footer)}>
        {/* 출처는 README 출처 표에, Storybook은 README의 링크에 모으고 화면에는 저작권 표시만 둡니다(#87). */}
        <small>© 2026 project zero</small>
      </footer>
    </>
  );
}
