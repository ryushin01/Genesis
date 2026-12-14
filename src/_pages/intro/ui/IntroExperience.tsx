/*
 * 인트로 화면의 움직이는 부분(클라이언트 컴포넌트).
 *
 * 하는 일
 * 1. 이야기의 장(표제 → 신화 → 얽힘 → 우주 → 전쟁 → 결말)을 세로로 길게 놓고, 스크롤에 따라 글자를 나타냈다 숨깁니다.
 * 2. 뒤에 깔린 <canvas>에 three.js 불사조 장면을 띄우고, 스크롤 위치를 장면에 알려 줍니다.
 * 3. 동작 줄이기를 켠 사용자에게는 장면 대신 정지 이미지를, 장면을 띄우지 못하면 CSS 배경을 보여 줍니다.
 *
 * 파일 구성: 스타일(stylex.create) → 컴포넌트 밖의 작은 함수들 → 컴포넌트(상태·이펙트·JSX).
 * 스크롤마다 바뀌는 값(투명도·진행률)은 React 상태가 아니라 CSS 변수에 직접 씁니다. 상태로 두면 스크롤할 때마다
 * 컴포넌트 전체를 다시 그리게 되어 느려지기 때문입니다.
 */
'use client';

// StyleX: 스타일을 자바스크립트 객체로 적으면 빌드할 때 CSS 파일로 뽑아 주는 도구. 실행 중에는 클래스 이름만 붙습니다.
import * as stylex from '@stylexjs/stylex';
// next/link: 페이지를 새로 받지 않고 화면만 바꾸는 링크(다음 화면을 미리 받아 두기도 합니다).
import Link from 'next/link';
// useEffect(그린 뒤 할 일), useEffectEvent(이펙트 안에서 부르는, 항상 최신 값을 읽는 함수), useRef(DOM·값 붙잡기), useState(상태).
import { type MouseEvent, useEffect, useEffectEvent, useRef, useState } from 'react';
import { SOURCES_URL } from '@/shared/config';
import { useReducedMotion } from '@/shared/lib';
import { introTheme, VisuallyHidden } from '@/shared/ui';
import { colors, fonts, fontSizes, space } from '@/shared/ui/tokens.stylex';
// import type: 타입만 가져옵니다. 장면 코드(three.js, 약 187 kB)가 첫 화면 번들에 딸려 오지 않습니다.
import type { PhoenixScene } from '../lib/createPhoenixScene';
import { CHAPTERS, FINALE_LENGTH, HERO_LENGTH } from '../model/chapters';
import type { CustomModelUrls } from '../model/customModels';
import { chapterReveal, chapterScrollTop, stickyProgress } from '../model/reveal';

// 여러 스타일이 함께 쓰는 미디어 쿼리와 길이. clamp(최소, 기준, 최대)는 화면 너비에 따라 변하되 범위를 넘지 않는 값입니다.
const REDUCED_MOTION = '@media (prefers-reduced-motion: reduce)';
const NARROW = '@media (max-width: 640px)';
const INSET_X = 'clamp(4px, 5vw, 96px)';
const CORNER_X = 'clamp(16px, 4vw, 56px)';
const CORNER_Y = 'clamp(16px, 4vh, 40px)';

// @keyframes를 StyleX로 적은 것. 스크롤 안내 선이 짧아졌다 길어지기를 되풀이합니다.
const cue = stylex.keyframes({
  '0%, 100%': { transform: 'scaleX(0.25)' },
  '50%': { transform: 'scaleX(1)' },
});

// 로딩 표시가 한 바퀴 도는 애니메이션.
const spin = stylex.keyframes({
  to: { rotate: '360deg' },
});

/*
 * 스타일 모음. stylex.create({ 이름: { CSS 속성: 값 } }) 꼴이고, JSX에서 {...stylex.props(styles.이름)}으로 붙입니다.
 * 속성 이름은 CSS의 kebab-case 대신 camelCase로 적습니다(background-color → backgroundColor).
 * 값 자리에 { default: 평소 값, 조건: 그때 값 }을 쓰면 미디어 쿼리·:hover 같은 조건을 줄 수 있습니다.
 */
const styles = stylex.create({
  root: {
    // CSS 변수(사용자 지정 속성). 스크롤할 때 스크립트가 이 값만 바꾸고, 아래 스타일이 var(--reveal), var(--progress)로 읽습니다.
    // --reveal: 장의 글자 불투명도(0~1), --progress: 전체를 얼마나 내렸는지(0~1).
    '--reveal': 1,
    '--progress': 0,
    position: 'relative',
    // 인트로의 영문·숫자는 Cormorant Unicase이고, 그 글꼴에 없는 한글은 다음 글꼴(우아한 세리프)로 넘어갑니다.
    fontFamily: fonts.display,
    color: colors.foreground,
    backgroundColor: colors.background,
    // svh: 모바일 주소창이 펼쳐져 있을 때의(가장 작은) 화면 높이의 1%. 100vh와 달리 주소창에 가려지지 않습니다.
    minHeight: '100svh',
    // 장면을 띄우지 않을 때(받는 중·실패·동작 줄이기) 보이는 적색 그러데이션 배경. 가상 요소(::before)를 화면에 고정해 그립니다.
    // background-attachment: fixed로도 되지만 스크롤할 때마다 메인 스레드에서 다시 칠하게 되어 느립니다. 장면이 뜨면 캔버스가 위를 덮습니다.
    '::before': {
      content: "''",
      position: 'fixed',
      inset: 0,
      backgroundImage:
        'radial-gradient(120% 90% at 70% 15%, #b3131a 0%, transparent 60%), linear-gradient(160deg, #8b0000 0%, #3d0003 75%, #1a0002 100%)',
      // 꾸밈이라 클릭을 가로채지 않게 합니다.
      pointerEvents: 'none',
    },
  },
  // 3D 장면을 그리는 캔버스. 화면에 고정해 두고 글이 그 위를 지나갑니다.
  canvas: {
    position: 'fixed',
    inset: '0 0 auto',
    width: '100%',
    // 배열은 "앞의 것을 먼저 쓰고, 알아듣는 브라우저는 뒤의 것으로 덮어쓴다"는 대체 값입니다(lvh를 모르면 vh).
    // lvh는 주소창이 접혔을 때의(가장 큰) 화면 높이입니다. 주소창이 접히고 펼쳐질 때마다 캔버스 크기가 바뀌면
    // 그리기 버퍼를 다시 만들어야 해서 뚝뚝 끊깁니다.
    height: ['100vh', '100lvh'],
    display: 'block',
  },
  // 동작 줄이기용: 움직이는 장면 대신 같은 장면의 정지 이미지를 배경에 깝니다.
  still: {
    position: 'fixed',
    inset: 0,
    backgroundImage: 'url(/intro/still-flight.webp)',
    backgroundSize: 'cover',
    backgroundPosition: 'center top',
    pointerEvents: 'none',
  },
  // 동작 줄이기용: 결말에 보이는, 로고가 된 장면의 이미지.
  stillFinale: {
    width: 'min(78vw, 560px)',
    aspectRatio: '16 / 10',
    borderRadius: '24px',
    backgroundImage: 'url(/intro/still-finale.webp)',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    boxShadow: '0 0 80px rgb(139 0 0 / 0.55)',
  },
  // 화면 아래쪽의 어두운 그러데이션 막. 밝은 장면 위에서도 흰 글자가 읽히게 합니다(명도 대비).
  scrim: {
    position: 'fixed',
    inset: 'auto 0 0',
    height: '62svh',
    backgroundImage: 'linear-gradient(to top, rgb(20 0 2 / 0.62), transparent)',
    pointerEvents: 'none',
  },
  // 왼쪽 위 로고 자리.
  brand: {
    position: 'fixed',
    top: 'clamp(20px, 3.4vw, 42px)',
    left: 'clamp(20px, 4vw, 56px)',
    zIndex: 2,
    fontSize: fontSizes.body,
    fontWeight: 700,
    letterSpacing: '0.02em',
  },
  logo: {
    display: 'block',
    width: '40px',
    height: '40px',
  },
  // 이야기 본문. 고정된 캔버스·막보다 위(z-index)에 놓습니다.
  story: {
    position: 'relative',
    zIndex: 1,
  },
  // 장 하나. 장면이 없을 때는 화면 하나 높이만 차지합니다.
  chapter: {
    minHeight: '100svh',
  },
  // 동적 스타일: 함수로 적으면 실행 중의 값을 받을 수 있습니다(StyleX가 CSS 변수로 바꿔 줌).
  // 장마다 스크롤 길이가 달라서 씁니다. 장면을 띄울 때만 붙입니다.
  chapterLength: (length: string) => ({
    height: length,
  }),
  // 장 안에서 글을 담는 상자. grid + placeItems: center는 가로세로 가운데 정렬의 가장 짧은 방법입니다.
  sticky: {
    display: 'grid',
    placeItems: 'center',
    minHeight: '100svh',
    padding: '88px clamp(20px, 5vw, 72px)',
  },
  // position: sticky: 스크롤해도 부모(장) 안에 있는 동안은 화면에 붙어 있습니다.
  // 장은 화면 몇 개 높이이고 글은 화면에 붙어 있으니, 스크롤하는 동안 글은 제자리에 있고 뒤의 장면만 흘러갑니다.
  stickyMotion: {
    position: 'sticky',
    top: 0,
    height: '100svh',
  },
  // 글자 투명도. 화면 전체 크기의 상자(sticky)가 아니라 글이 든 안쪽 요소에만 줍니다.
  // 큰 상자에 주면 장이 바뀔 때마다 브라우저가 큰 레이어를 새로 칠해 프레임이 밀립니다.
  revealed: {
    opacity: 'var(--reveal)',
  },
  // will-change: opacity는 "이 요소의 투명도가 곧 바뀐다"고 미리 알려 GPU가 따로 처리하게 합니다. 대신 메모리를 쓰므로
  // 화면 근처의 장에만 켭니다. stylex.when.ancestor(…)는 "조상 요소가 이 조건일 때"라는 뜻이고,
  // 조상에는 stylex.defaultMarker()로 표식을 붙여 둡니다(아래 chapterProps).
  revealedNear: {
    willChange: {
      default: null,
      [stylex.when.ancestor('[data-near="true"]')]: 'opacity',
    },
  },
  // 첫 화면(표제): 큰 제목을 위에, 설명과 스크롤 안내를 아래에 둡니다.
  hero: {
    alignItems: 'end',
    justifyItems: 'start',
    paddingBottom: { default: 'clamp(28px, 5vh, 56px)', [NARROW]: '76px' },
    gridTemplateRows: '1fr auto auto',
    rowGap: space.gutter,
  },
  title: {
    gridRow: 1,
    alignSelf: 'end',
    fontWeight: 400,
    width: '100%',
  },
  // "project" 줄.
  titleLead: {
    display: 'block',
    marginLeft: INSET_X,
    fontSize: 'clamp(3rem, 7.4vw, 7.5rem)',
    letterSpacing: '-0.045em',
    lineHeight: 1,
  },
  // "zero" 줄. 화면 너비의 30%까지 커지는 큰 글자를 오른쪽에 붙입니다.
  titleZero: {
    display: 'block',
    marginTop: '-0.14em',
    fontFamily: fonts.display,
    fontSize: 'clamp(9rem, 30vw, 33rem)',
    lineHeight: 0.82,
    letterSpacing: '-0.02em',
    textAlign: 'right',
    textShadow: '0 6px 60px rgb(40 0 0 / 0.55)',
  },
  tagline: {
    fontSize: 'clamp(1rem, 1.6vw, 1.4rem)',
    marginLeft: INSET_X,
  },
  scrollCue: {
    display: 'flex',
    alignItems: 'center',
    gap: space.gutter,
    marginLeft: INSET_X,
    fontSize: fontSizes.label,
  },
  // 스크롤 안내 선. transform-origin: left라서 왼쪽 끝을 기준으로 길이(scaleX)가 변합니다. 동작 줄이기에서는 움직이지 않습니다.
  scrollLine: {
    width: '72px',
    height: '1px',
    backgroundColor: 'currentcolor',
    transformOrigin: 'left',
    animationName: { default: cue, [REDUCED_MOTION]: 'none' },
    animationDuration: '2.4s',
    animationTimingFunction: 'ease-in-out',
    animationIterationCount: 'infinite',
  },
  // 배경 애니메이션을 정지하면 스크롤 안내 선도 멈춥니다.
  paused: {
    animationPlayState: 'paused',
  },
  // 전쟁 장: 밝은 장면을 가리지 않게 글을 아래로 내립니다.
  bottom: {
    alignItems: 'end',
  },
  // 장 문구. 글자 뒤에 어두운 그림자를 깔아 밝은 장면 위에서도 읽히게 합니다.
  copy: {
    maxWidth: '62rem',
    textAlign: 'center',
    textShadow: '0 2px 28px rgb(30 0 0 / 0.75), 0 0 6px rgb(30 0 0 / 0.5)',
  },
  // 문장 위의 큰 영문 표제(myths, cosmos…).
  accent: {
    fontFamily: fonts.display,
    fontSize: 'clamp(5rem, 15vw, 14rem)',
    lineHeight: 0.95,
  },
  // 서사 문장. 한글은 우아한 세리프, 문장 속 영문(SF)은 Cormorant Unicase로 그려집니다.
  line: {
    marginTop: '0.4em',
    fontFamily: fonts.display,
    fontSize: 'clamp(1.75rem, 4.4vw, 4rem)',
    fontWeight: 600,
    lineHeight: 1.22,
    letterSpacing: '-0.03em',
  },
  // 문장의 한 줄. <span>을 block으로 바꿔 줄마다 내려 씁니다(<br>보다 낭독기에 자연스럽게 이어 읽힘).
  lineBreak: {
    display: 'block',
  },
  // 결말 장: 제목·버튼·출처를 아래쪽에 모읍니다.
  finale: {
    alignContent: 'end',
    paddingBottom: 'clamp(56px, 7vh, 88px)',
    justifyItems: 'center',
    rowGap: 'clamp(28px, 5vh, 48px)',
    textAlign: 'center',
  },
  finaleTitle: {
    fontSize: 'clamp(1.5rem, 3.2vw, 2.75rem)',
    fontWeight: 600,
    lineHeight: 1.28,
    letterSpacing: '-0.03em',
    textShadow: '0 2px 24px rgb(0 0 0 / 0.9)',
  },
  // "메인으로 들어가기" 버튼(링크). 누르기 쉬운 56px 높이의 알약 모양입니다.
  enter: {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: '56px',
    padding: '0 34px',
    borderRadius: '999px',
    backgroundColor: '#fff',
    color: colors.primary,
    fontSize: '18px',
    fontWeight: 700,
    textDecoration: 'none',
    // 마우스를 올리면 살짝 커지며 빛납니다. 동작 줄이기에서는 전환 없이 바로 바뀝니다.
    transition: { default: 'transform 0.25s ease, box-shadow 0.25s ease', [REDUCED_MOTION]: 'none' },
    transform: { default: null, ':hover': 'scale(1.04)' },
    boxShadow: { default: null, ':hover': '0 0 44px rgb(255 90 60 / 0.75)' },
  },
  // 키보드 초점 외곽선. :focus-visible은 키보드로 왔을 때만 맞는 조건이라 마우스 클릭에는 테두리가 생기지 않습니다.
  // 외곽선을 없애기만 하면(outline: none) 키보드 사용자가 지금 어디 있는지 알 수 없으므로 반드시 보여 줍니다.
  focusRing: {
    outline: { default: null, ':focus-visible': `${space.focusRing} solid ${colors.foreground}` },
    outlineOffset: { default: null, ':focus-visible': '4px' },
  },
  credit: {
    fontSize: fontSizes.caption,
    textShadow: '0 1px 8px rgb(0 0 0 / 0.9)',
  },
  // 출처 링크. 작은 글자라도 누르기 쉬운 높이(24px 이상)가 되도록 위아래 여백을 줍니다.
  creditLink: {
    display: 'inline-block',
    paddingBlock: '4px',
    textUnderlineOffset: '0.2em',
  },
  // 왼쪽 아래 정지 버튼.
  pause: {
    position: 'fixed',
    left: CORNER_X,
    bottom: { default: CORNER_Y, [NARROW]: '14px' },
    zIndex: 3,
    display: 'grid',
    placeItems: 'center',
    width: space.tapLarge,
    height: space.tapLarge,
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgb(255 255 255 / 0.75)',
    borderRadius: '50%',
    backgroundColor: 'rgb(40 0 2 / 0.55)',
    color: colors.foreground,
    fontSize: fontSizes.label,
    cursor: 'pointer',
  },
  // 오른쪽 가장자리의 진행 막대. 높이를 바꾸는 대신 scaleY로 늘려 레이아웃 계산 없이(합성만으로) 움직입니다.
  progress: {
    position: 'fixed',
    zIndex: 2,
    top: 0,
    right: 0,
    width: '2px',
    height: '100%',
    backgroundColor: colors.foreground,
    transform: 'scaleY(var(--progress))',
    transformOrigin: 'top',
  },
  // 장면을 받는 동안 화면을 덮는 로딩 화면.
  loader: {
    position: 'fixed',
    inset: 0,
    zIndex: 4,
    display: 'grid',
    placeContent: 'center',
    justifyItems: 'center',
    gap: '14px',
    backgroundColor: '#140001',
    fontSize: fontSizes.body,
    pointerEvents: 'none',
  },
  // 빙글 도는 원. 테두리 한쪽(위)만 밝게 해서 도는 것이 보입니다.
  loaderMark: {
    width: '56px',
    height: '56px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgb(255 255 255 / 0.35)',
    borderTopColor: colors.foreground,
    borderRadius: '50%',
    animationName: { default: spin, [REDUCED_MOTION]: 'none' },
    animationDuration: '1.1s',
    animationTimingFunction: 'linear',
    animationIterationCount: 'infinite',
  },
  loaderValue: {
    fontFamily: fonts.mono,
    fontSize: fontSizes.caption,
  },
  // 오른쪽 아래의 칩: 지금 지나는 장의 이름.
  chip: {
    position: 'fixed',
    right: CORNER_X,
    bottom: CORNER_Y,
    zIndex: 3,
    display: 'flex',
    alignItems: 'center',
    minHeight: space.tap,
    padding: '0 18px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgb(255 255 255 / 0.55)',
    borderRadius: '999px',
    backgroundColor: 'rgb(40 0 2 / 0.45)',
    fontFamily: fonts.display,
    fontSize: '20px',
    // 뒤 배경을 흐리게 비추는 유리 효과.
    backdropFilter: 'blur(6px)',
    // 버튼이라 글자색을 물려받게 하고(버튼은 기본으로 물려받지 않음) 누를 수 있다는 것을 커서로 알립니다.
    color: colors.foreground,
    cursor: 'pointer',
  },
  // 장 바로가기 목록(칩을 누르면 칩 바로 위에 뜹니다). popover는 브라우저가 화면 가운데에 놓으므로 자리를 다시 정합니다.
  chapterList: {
    position: 'fixed',
    inset: `auto ${CORNER_X} calc(${CORNER_Y} + ${space.tap} + 8px) auto`,
    margin: 0,
    padding: '6px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgb(255 255 255 / 0.55)',
    borderRadius: '22px',
    backgroundColor: 'rgb(40 0 2 / 0.92)',
    color: colors.foreground,
    fontFamily: fonts.display,
    fontSize: '20px',
  },
  // 목록의 항목. 누르기 쉬운 높이(44px)를 주고, 마우스를 올리거나 지금 지나는 장이면 밝게 표시합니다.
  chapterLink: {
    display: 'flex',
    alignItems: 'center',
    minHeight: space.tap,
    padding: '0 18px',
    borderRadius: '999px',
    backgroundColor: { default: null, ':hover': 'rgb(255 255 255 / 0.16)' },
    // 지금 지나는 장은 밑줄로도 알립니다(색에만 기대지 않음).
    textDecorationLine: { default: 'none', ':is([aria-current])': 'underline' },
    textUnderlineOffset: '6px',
  },
  // 마우스를 따라오는 원. 기본 커서는 그대로 두고 꾸밈으로 얹습니다.
  cursor: {
    position: 'fixed',
    top: 0,
    left: 0,
    zIndex: 5,
    // 손가락으로 쓰는 기기(pointer: coarse)에는 마우스가 없으므로 그리지 않습니다.
    display: { default: null, '@media (pointer: coarse)': 'none' },
    width: space.tap,
    height: space.tap,
    // 원의 가운데가 마우스 끝에 오도록 원 크기의 절반(22px)만큼 당깁니다.
    margin: '-22px 0 0 -22px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgb(255 255 255 / 0.7)',
    borderRadius: '50%',
    // data-visible='true'일 때만 보입니다. 마우스를 움직이기 전에는 왼쪽 위 구석에 있으므로 숨겨 둡니다.
    opacity: { default: 0, ':is([data-visible="true"])': 1 },
    pointerEvents: 'none',
    // 위치는 조금 늦게 따라오게 해 부드럽게 보이게 합니다.
    transition: 'translate 0.18s ease-out, opacity 0.3s',
  },
});

/**
 * 장면을 받아 띄우는 단계.
 * 모양이 다른 객체 셋을 | 로 이은 "구별된 유니온"입니다. status로 어느 단계인지 가르고, 받는 중일 때만 percent가 있습니다.
 * 상태를 준비됨·실패·백분율 세 개로 따로 두면 "준비됐는데 실패"처럼 있을 수 없는 조합이 생기는데, 값 하나로 두면 생기지 않습니다.
 */
type SceneLoad = { status: 'loading'; percent: number } | { status: 'ready' } | { status: 'failed' };

// 처음 상태. 컴포넌트 밖에 두어 언제나 같은 객체입니다(같은 값을 다시 넣으면 React가 다시 그리지 않음).
const LOADING: SceneLoad = { status: 'loading', percent: 0 };

// 교체 모델이 없을 때의 기본값. 컴포넌트 밖에 두어 언제나 같은 객체라, 장면을 만드는 effect가 렌더마다 다시 돌지 않습니다.
const NO_CUSTOM_MODELS: CustomModelUrls = {};

/** 장 바로가기 목록: 표제 → 이야기 장들 → 결말. id는 장(section)의 id(chapter-…)가 됩니다. */
const CHAPTER_NAV = [
  { id: 'prologue', name: 'Prologue' },
  ...CHAPTERS.map((chapter) => ({ id: chapter.id, name: chapter.accent })),
  { id: 'zero', name: 'zero' },
];

/** 문서를 얼마나 내렸는지(0 = 맨 위, 1 = 맨 아래). 내릴 곳이 없으면 0입니다. */
function readScrollProgress() {
  // 전체 문서 높이에서 화면 높이를 뺀 것이 실제로 스크롤할 수 있는 거리입니다.
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? window.scrollY / max : 0;
}

/**
 * 장(section)의 글이 다 보이는 자리로 문서를 옮깁니다. 장 바로가기와 장 주소(/#chapter-war)가 함께 씁니다.
 * 장이 아닌 요소(본문 바로가기의 대상 등)면 아무것도 하지 않습니다.
 */
function scrollToChapter(section: HTMLElement) {
  const index = CHAPTER_NAV.findIndex((chapter) => `chapter-${chapter.id}` === section.id);
  if (index < 0) return;
  window.scrollTo({
    top: chapterScrollTop(index, CHAPTER_NAV.length, section.offsetTop, section.offsetHeight, window.innerHeight),
  });
}

/**
 * 지금 장을 주소(#chapter-…)에 남깁니다. 그 주소를 공유하거나 새로 고치면 같은 장에서 시작합니다.
 * 기록을 쌓지 않고 바꿔(replaceState) 뒤로 가기가 장마다 멈추지 않게 하고, 표제 장은 #이 없는 원래 주소로 둡니다.
 */
function rememberChapter(sectionId: string) {
  const hash = sectionId === `chapter-${CHAPTER_NAV[0]?.id}` ? '' : `#${sectionId}`;
  // 같은 주소를 다시 쓰지 않습니다(Safari는 replaceState 횟수를 제한합니다).
  if (window.location.hash === hash) return;
  window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${hash}`);
}

/**
 * 마우스를 따라오는 원을 움직이는 ref 콜백.
 *
 * ref에는 useRef로 만든 객체 말고 함수도 줄 수 있습니다. 요소가 화면에 붙을 때 그 요소를 인수로 불리고,
 * React 19부터는 여기서 돌려준 함수가 요소가 떼어질 때 불립니다(이펙트의 정리 함수와 같은 꼴).
 * "이 요소가 있는 동안만 필요한 일"을 요소 옆에 붙여 둘 수 있어 useRef + useEffect 한 쌍보다 짧습니다.
 * 컴포넌트 밖에 둔 까닭: 안에 두면 렌더링마다 새 함수가 되어 React가 매번 떼었다 다시 붙입니다.
 */
function followPointer(cursor: HTMLDivElement) {
  // AbortController: "그만"이라는 신호를 보내는 도구. 리스너를 달 때 signal을 넘겨 두면 abort() 한 번으로 모두 떨어집니다.
  const listening = new AbortController();
  // 객체에서 signal만 꺼내는 구조 분해.
  const { signal } = listening;
  window.addEventListener(
    'pointermove',
    (event) => {
      // 터치·펜은 따라올 마우스가 없으므로 건너뜁니다.
      if (event.pointerType !== 'mouse') return;
      // left/top 대신 translate를 바꿉니다. 레이아웃을 다시 계산하지 않아 빠릅니다.
      cursor.style.setProperty('translate', `${event.clientX}px ${event.clientY}px`);
      cursor.dataset.visible = 'true';
    },
    // passive: true는 "이 리스너는 스크롤을 막지 않는다"는 약속이라 브라우저가 기다리지 않고 바로 스크롤합니다.
    { passive: true, signal },
  );
  // 마우스가 창 밖으로 나가면 원이 가장자리에 남지 않게 숨깁니다. delete로 data-visible 속성을 지웁니다.
  document.documentElement.addEventListener('pointerleave', () => delete cursor.dataset.visible, { signal });
  // 정리 함수: 요소가 사라질 때 리스너 둘을 한 번에 뗍니다.
  return () => listening.abort();
}

/**
 * 인트로 화면. 서버 컴포넌트 IntroPage가 그립니다.
 * @param customModels public/models/custom에서 찾은 교체 모델 주소(IntroPage가 빌드할 때 읽어 넘김)
 */
export function IntroExperience({ customModels = NO_CUSTOM_MODELS }: { customModels?: CustomModelUrls }) {
  // null(아직 모름) / true(동작 줄이기 켬) / false(끔). 서버와 첫 렌더에서는 null입니다.
  const reducedMotion = useReducedMotion();
  // "=== false", "=== true"로 정확히 비교합니다. !reducedMotion으로 쓰면 null(모름)일 때도 장면을 띄우게 되어
  // 동작 줄이기 사용자에게 잠깐이라도 움직이는 화면이 보일 수 있습니다.
  const motionOn = reducedMotion === false;
  const still = reducedMotion === true;
  // DOM 요소를 가리키는 ref들. JSX의 ref={…}에 넘기면 그려진 뒤 .current에 실제 요소가 들어옵니다.
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // 만든 장면을 담아 두는 ref. ref의 값은 바뀌어도 다시 그리지 않으므로, 화면에 보이지 않는 값을 기억할 때 씁니다.
  const sceneRef = useRef<PhoenixScene | null>(null);
  const chipRef = useRef<HTMLSpanElement>(null);
  const chapterListRef = useRef<HTMLElement>(null);
  // 주소의 장으로 옮기는 일을 이미 했는지. 화면에 보이지 않는 값이라 ref에 둡니다.
  const hashHandled = useRef(false);
  // 상태: 바뀌면 화면을 다시 그리는 값. [지금 값, 바꾸는 함수] 쌍을 구조 분해로 받습니다.
  const [load, setLoad] = useState(LOADING);
  const [paused, setPaused] = useState(false);
  const sceneReady = load.status === 'ready';

  // 이펙트 ①: 스크롤에 맞춰 장의 투명도·진행 막대·장 이름을 고칩니다.
  // 이펙트는 화면을 그린 뒤 실행되고, 돌려준 함수(정리)는 다음 실행 직전과 컴포넌트가 사라질 때 불립니다.
  useEffect(() => {
    const root = rootRef.current;
    // 장면을 띄우지 않으면(동작 줄이기·아직 모름) 할 일이 없습니다.
    if (!motionOn || !root) return;

    // 장(section)들을 한 번만 찾아 둡니다. querySelectorAll의 결과는 배열이 아니라서 Array.from으로 바꿉니다.
    const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-chapter]'));
    // 장마다 마지막에 쓴 투명도. 같은 값을 다시 쓰지 않으려고 기억합니다.
    const reveals = sections.map(() => '');
    // 예약한 requestAnimationFrame의 번호(0이면 예약 없음).
    let frame = 0;
    const update = () => {
      frame = 0;
      // "읽기를 모두 끝낸 뒤 쓰기"가 원칙입니다. 위치를 읽고(getBoundingClientRect) 스타일을 쓰기를 번갈아 하면
      // 브라우저가 읽을 때마다 레이아웃을 다시 계산합니다(레이아웃 스래싱).
      const viewport = window.innerHeight;
      const total = readScrollProgress();
      const rects = sections.map((section) => section.getBoundingClientRect());

      // 여기부터 쓰기. 장면에 진행도를 알리고(?.: 장면이 아직 없으면 건너뜀), 진행 막대용 CSS 변수를 고칩니다.
      sceneRef.current?.setProgress(total);
      root.style.setProperty('--progress', total.toFixed(4));
      rects.forEach((rect, index) => {
        const section = sections[index];
        // 장의 위치 → 진행도(0~1) → 불투명도. toFixed(3)으로 소수 셋째 자리까지만 써서 미세한 차이로 다시 쓰지 않게 합니다.
        const reveal = chapterReveal(stickyProgress(rect.top, rect.height, viewport), {
          first: index === 0,
          last: index === sections.length - 1,
        }).toFixed(3);
        if (reveal !== reveals[index]) {
          reveals[index] = reveal;
          section.style.setProperty('--reveal', reveal);
        }
        // 화면의 위아래로 25%까지를 "근처"로 봅니다. 근처의 장만 합성 레이어로 올립니다(will-change).
        // 모두 올리면 전체 화면 크기의 레이어가 장 수만큼 생겨 메모리를 많이 씁니다.
        const near = String(rect.bottom > -viewport * 0.25 && rect.top < viewport * 1.25);
        if (section.dataset.near !== near) section.dataset.near = near;
        // 화면 가운데를 지나는 장의 이름을 칩에 씁니다. 상태 대신 textContent를 직접 고쳐 다시 그리지 않습니다.
        if (chipRef.current && rect.top <= viewport / 2 && rect.bottom > viewport / 2) {
          const name = section.dataset.name ?? '';
          if (chipRef.current.textContent !== name) {
            chipRef.current.textContent = name;
            // 장이 바뀐 순간에만: 목록에서 지금 장을 알리고(aria-current), 주소에도 남깁니다.
            chapterListRef.current?.querySelectorAll('a').forEach((link) => {
              if (link.hash === `#${section.id}`) link.setAttribute('aria-current', 'location');
              else link.removeAttribute('aria-current');
            });
            rememberChapter(section.id);
          }
        }
      });
    };
    // 스크롤 이벤트는 한 프레임에 여러 번 올 수 있습니다. 이미 예약했으면 또 하지 않아, 프레임마다 한 번만 고칩니다.
    // requestAnimationFrame은 "다음 화면을 그리기 직전에 불러 줘"라는 예약입니다.
    const request = () => {
      if (frame === 0) frame = requestAnimationFrame(update);
    };

    // 장 주소(/#chapter-war)로 열었으면 그 장의 글이 보이는 자리로 옮깁니다. 브라우저는 장의 맨 위로만 옮기는데,
    // 거기서는 아직 글이 나타나지 않습니다. 페이지를 연 뒤 한 번만 합니다(동작 줄이기를 껐다 켜도 다시 옮기지 않음).
    if (!hashHandled.current) {
      hashHandled.current = true;
      const target = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null;
      if (target) scrollToChapter(target);
    }
    // 처음 한 번은 바로 맞춥니다(새로 고침으로 중간에서 시작할 수도 있음).
    update();
    // signal을 넘겨 두면 정리할 때 abort() 한 번으로 리스너가 모두 떨어집니다(removeEventListener를 짝지어 적지 않아도 됨).
    const listening = new AbortController();
    window.addEventListener('scroll', request, { passive: true, signal: listening.signal });
    window.addEventListener('resize', request, { signal: listening.signal });

    // 정리: 리스너를 떼고 예약한 프레임을 취소합니다.
    return () => {
      listening.abort();
      cancelAnimationFrame(frame);
    };
    // 의존성 배열: motionOn이 바뀔 때만(동작 줄이기를 켜고 끌 때) 이펙트를 다시 실행합니다.
  }, [motionOn]);

  // 이펙트 이벤트: 다 만든 장면을 받아 쓰는 함수.
  // 아래 이펙트 ②는 장면을 만드는 데 몇 초가 걸리고, 그 사이에 사용자가 정지 버튼 상태를 바꿨을 수 있습니다.
  // useEffectEvent로 만든 함수는 "불리는 그 순간의" 최신 paused를 읽습니다. 그러면서도 이펙트의 의존성이 아니라서,
  // paused가 바뀌어도 이펙트 ②(장면 만들기)가 다시 실행되지 않습니다. 예전에는 값을 ref에 따로 베껴 두어야 했습니다.
  const adoptScene = useEffectEvent((scene: PhoenixScene) => {
    scene.setPaused(paused);
    // 새로 고침으로 중간에서 시작했어도 장면이 그 위치에서 시작하게 합니다.
    scene.setProgress(readScrollProgress());
    sceneRef.current = scene;
    // 준비됨으로 바꾸면 로딩 화면이 사라지고 정지 버튼이 나타납니다.
    setLoad({ status: 'ready' });
  });

  // 이펙트 ②: 장면(three.js) 코드를 따로 받아 캔버스에 띄우고, 화면을 떠나면 치웁니다.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!motionOn || !canvas) return;

    // 이 신호 하나로 ① 받던 모델 ② 만들던 장면 ③ 포인터 리스너를 한 번에 멈춥니다.
    const loading = new AbortController();
    const { signal } = loading;
    window.addEventListener(
      'pointermove',
      (event) => {
        // 마우스 위치를 화면 가운데 기준 -0.5~0.5로 바꿔 장면에 넘깁니다(카메라가 조금 따라 돕니다).
        if (event.pointerType !== 'mouse') return;
        sceneRef.current?.setPointer(event.clientX / window.innerWidth - 0.5, event.clientY / window.innerHeight - 0.5);
      },
      { passive: true, signal },
    );

    // import()는 그 파일을 "필요할 때" 따로 받습니다(코드 나누기). 장면 코드는 크기 때문에 첫 화면 번들에 넣지 않습니다.
    // Promise의 then 안에서 async/await를 써서 순서대로 적습니다.
    import('../lib/createPhoenixScene')
      .then(async ({ createPhoenixScene }) => {
        // 코드를 받는 사이에 화면을 떠났으면 그만둡니다.
        if (signal.aborted) return;
        let lastPercent = -1;
        const scene = await createPhoenixScene(canvas, {
          signal,
          customModels,
          onProgress: (ratio) => {
            // 진행 이벤트는 초당 수십 번 옵니다. 백분율(정수)이 바뀔 때만 상태를 고쳐, 필요 없이 다시 그리지 않습니다.
            const percent = Math.round(ratio * 100);
            if (signal.aborted || percent === lastPercent) return;
            lastPercent = percent;
            setLoad({ status: 'loading', percent });
          },
        });
        // 장면을 만드는 사이에 화면을 떠났으면 방금 만든 장면을 바로 치웁니다(WebGL 자원이 새지 않게).
        if (signal.aborted) {
          scene.dispose();
          return;
        }
        adoptScene(scene);
      })
      // WebGL을 쓸 수 없거나 모델을 받지 못하면 CSS 배경과 글자만으로 보여 줍니다. 우리가 멈춘 것(abort)은 실패가 아닙니다.
      .catch(() => {
        if (!signal.aborted) setLoad({ status: 'failed' });
      });

    // 정리: 받던 것을 멈추고, 장면을 치우고, 다음에 다시 만들 때 로딩 화면부터 보이도록 처음 상태로 돌립니다.
    return () => {
      loading.abort();
      sceneRef.current?.dispose();
      sceneRef.current = null;
      setLoad(LOADING);
    };
  }, [motionOn, customModels]);

  // 상태에서 계산할 수 있는 값은 상태로 따로 두지 않고 렌더링할 때 계산합니다.
  const isLoading = motionOn && load.status === 'loading';

  // 정지 버튼: 상태를 바꿔 버튼 모양을 고치고, 장면에도 바로 알립니다.
  const togglePaused = () => {
    const next = !paused;
    setPaused(next);
    sceneRef.current?.setPaused(next);
  };

  // 메인으로 들어가는 링크를 눌렀을 때: 화면이 바뀌기 전에 그리기부터 멈춥니다(마지막 그림은 캔버스에 남음).
  // GPU 없이 그리는 기기에서는 장면이 메인 스레드를 차지해 화면 전환이 몇 초씩 밀리기 때문입니다.
  const leave = (event: MouseEvent<HTMLAnchorElement>) => {
    // 새 탭으로 여는 클릭(가운데 단추, Ctrl·⌘·Shift·Alt와 함께)은 이 화면에 남으므로 멈추지 않습니다.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    sceneRef.current?.stop();
  };

  // 키보드(Tab)로 버튼에 왔을 때도 깃털이 내려앉은 맨 아래 장면에서 버튼이 보이게 끝까지 내립니다.
  // 장 바로가기: 고른 장의 글이 다 보이는 자리로 옮깁니다. 표제는 맨 위, 결말은 맨 아래(로고와 버튼이 보이는 곳),
  // 나머지는 장의 한가운데입니다(글은 장의 28~76% 구간에서 다 보임).
  const goToChapter = (event: MouseEvent<HTMLAnchorElement>) => {
    const section = document.getElementById(event.currentTarget.hash.slice(1));
    if (!section) return;
    // 링크의 기본 동작(장의 맨 위로 이동)을 막고 직접 옮깁니다. 장의 맨 위에서는 아직 글이 나타나지 않습니다.
    event.preventDefault();
    scrollToChapter(section);
    // 고른 장을 주소에 남깁니다(공유·새로 고침용).
    rememberChapter(section.id);
    // 목록을 닫습니다. 테스트 환경(jsdom)처럼 Popover를 모르는 곳에서는 건너뜁니다.
    chapterListRef.current?.hidePopover?.();
  };

  const showFinale = () => {
    window.scrollTo({ top: document.documentElement.scrollHeight });
  };

  // 장(section)에 붙일 속성을 만드는 함수. stylex.props에 false가 오면 무시하므로 `조건 && 스타일`로 골라 붙입니다.
  // stylex.defaultMarker(): 자식이 "조상이 이 조건일 때"(stylex.when.ancestor) 스타일을 쓸 수 있게 하는 표식입니다.
  const chapterProps = (length: number) =>
    stylex.props(styles.chapter, motionOn && styles.chapterLength(`${length}svh`), stylex.defaultMarker());
  // 여러 요소가 함께 쓰는 스타일 묶음. 배열로 넘기면 차례로 합쳐집니다.
  const sticky = [styles.sticky, motionOn && styles.stickyMotion];
  const revealed = [styles.revealed, motionOn && styles.revealedNear];

  return (
    <div
      ref={rootRef}
      {...stylex.props(introTheme, styles.root)}
      data-motion={motionOn ? 'on' : 'off'}
      data-scene={load.status}
      data-paused={paused ? 'true' : undefined}
    >
      {/* 장면을 띄울 때만 캔버스를 둡니다. 꾸밈이라 낭독기에는 숨깁니다(aria-hidden). `조건 ? A : null`은 조건부 렌더링입니다. */}
      {motionOn ? <canvas ref={canvasRef} {...stylex.props(styles.canvas)} aria-hidden="true" /> : null}
      {still ? <div {...stylex.props(styles.still)} aria-hidden="true" data-still="flight" /> : null}
      <div {...stylex.props(styles.scrim)} aria-hidden="true" />
      {/* 화면 낭독기용 로딩 알림. role="status" 영역은 "처음부터 있던" 요소의 글이 바뀔 때만 읽힙니다. */}
      {/* 그래서 영역은 항상 두고 글만 바꿉니다. 아래의 보이는 로딩 화면은 같은 내용이라 낭독기에 숨깁니다. */}
      <VisuallyHidden role="status">{isLoading ? '불사조를 깨우는 중' : ''}</VisuallyHidden>
      {motionOn && load.status === 'loading' ? (
        <div {...stylex.props(styles.loader)} aria-hidden="true">
          <span {...stylex.props(styles.loaderMark)} />
          <span>불사조를 깨우는 중</span>
          <span {...stylex.props(styles.loaderValue)}>{load.percent}%</span>
        </div>
      ) : null}

      <header {...stylex.props(styles.brand)}>
        {/* 40px 로고 한 장이라 next/image(이미지 최적화 런타임, 번들 예산 초과) 대신 <img>를 씁니다. */}
        {/* srcSet: 1배 화면에는 표시 크기와 같은 40px 그림을, 고해상도 화면에는 원본을 줍니다. 큰 그림을 줄여 그리면 브라우저가 */}
        {/* 그때그때 다른 화질로 그려 화면 캡처(시각 회귀 검사)가 픽셀 단위로 흔들립니다. width·height는 자리를 미리 잡아 화면 밀림을 막습니다. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/logo.webp"
          srcSet="/brand/logo-40.webp 1x, /brand/logo.webp 3x"
          alt="project zero"
          width={40}
          height={40}
          {...stylex.props(styles.logo)}
        />
      </header>
      {/* 정지 버튼은 화면 왼쪽 아래에 보이지만, 코드에서는 이야기보다 앞에 둡니다. 키보드 초점은 코드 순서를 따르므로 먼저 닿습니다. */}
      {motionOn && sceneReady ? (
        <button
          type="button"
          {...stylex.props(styles.pause, styles.focusRing)}
          onClick={togglePaused}
          aria-label={paused ? '배경 애니메이션 재생' : '배경 애니메이션 정지'}
        >
          {/* 기호(▶, Ⅱ)는 낭독기가 이상하게 읽을 수 있어 숨기고, 버튼의 이름은 aria-label이 맡습니다. */}
          <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
        </button>
      ) : null}

      {/* 장 바로가기. 칩(지금 지나는 장의 이름)이 버튼이고, 누르면 장 목록이 뜹니다. 화면 18개 분량의 스크롤을 건너뛸 수 있습니다.
          popover + popoverTarget: 열고 닫기, Esc, 바깥을 누르면 닫기를 브라우저가 맡습니다(자바스크립트 없음).
          정지 버튼처럼 이야기보다 앞에 두어 키보드로 먼저 닿게 합니다. */}
      {motionOn ? (
        <>
          <button type="button" popoverTarget="intro-chapters" {...stylex.props(styles.chip, styles.focusRing)}>
            <span ref={chipRef} lang="en">
              Prologue
            </span>
            <VisuallyHidden> 장 바로가기</VisuallyHidden>
          </button>
          <nav ref={chapterListRef} id="intro-chapters" popover="auto" aria-label="장 바로가기" {...stylex.props(styles.chapterList)}>
            <ol>
              {CHAPTER_NAV.map((chapter, index) => (
                <li key={chapter.id}>
                  {/* aria-current: 처음에는 표제 장이고, 그 뒤로는 스크롤 이펙트가 칩 글자와 함께 직접 옮깁니다(다시 그리지 않음). */}
                  <a
                    href={`#chapter-${chapter.id}`}
                    aria-current={index === 0 ? 'location' : undefined}
                    lang="en"
                    onClick={goToChapter}
                    {...stylex.props(styles.chapterLink, styles.focusRing)}
                  >
                    {chapter.name}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </>
      ) : null}

      <main {...stylex.props(styles.story)}>
        {/* 표제 장. data-chapter는 위 이펙트가 장을 찾는 표시, data-name은 칩에 보일 이름입니다. */}
        <section id="chapter-prologue" {...chapterProps(HERO_LENGTH)} data-chapter data-name="Prologue">
          <div {...stylex.props(sticky, styles.hero)}>
            {/* lang="en": 이 부분은 영어라고 알려 낭독기가 영어 발음으로 읽게 합니다. */}
            <h1 {...stylex.props(styles.title, revealed)} lang="en">
              <span {...stylex.props(styles.titleLead)}>project</span>
              <span {...stylex.props(styles.titleZero)}>zero</span>
            </h1>
            <p {...stylex.props(styles.tagline, revealed)}>신화에서 우주 전쟁까지, 프로젝트 제로</p>
            <p {...stylex.props(styles.scrollCue, revealed)}>
              아래로 스크롤하세요
              <span {...stylex.props(styles.scrollLine, paused && styles.paused)} aria-hidden="true" />
            </p>
          </div>
        </section>

        {/* 이야기 장들. 데이터(CHAPTERS)를 map으로 돌려 같은 모양의 장을 만듭니다. */}
        {CHAPTERS.map((chapter) => (
          <section key={chapter.id} id={`chapter-${chapter.id}`} {...chapterProps(chapter.length)} data-chapter data-name={chapter.accent}>
            <div {...stylex.props(sticky, chapter.placement === 'bottom' && styles.bottom)}>
              <div {...stylex.props(styles.copy, revealed)}>
                {/* 큰 영문 표제는 꾸밈이라 낭독기에 숨깁니다(뜻은 아래 한글 문장이 전합니다). */}
                <p {...stylex.props(styles.accent)} lang="en" aria-hidden="true">
                  {chapter.accent}
                </p>
                <p {...stylex.props(styles.line)}>
                  {chapter.lines.map((line) => (
                    <span key={line} {...stylex.props(styles.lineBreak)}>
                      {line}
                    </span>
                  ))}
                </p>
              </div>
            </div>
          </section>
        ))}

        {/* 결말 장. */}
        <section id="chapter-zero" {...chapterProps(FINALE_LENGTH)} data-chapter data-name="zero">
          <div {...stylex.props(sticky, styles.finale)}>
            {still ? <div {...stylex.props(styles.stillFinale)} aria-hidden="true" data-still="finale" /> : null}
            <h2 {...stylex.props(styles.finaleTitle, revealed)}>
              모든 것은
              <br />
              제로에서 시작된다
            </h2>
            {/* onFocus: 키보드로 초점이 오면 맨 아래로 내림. onClick: 떠나기 전에 장면 그리기를 멈춤. */}
            <Link href="/main" {...stylex.props(styles.enter, styles.focusRing, revealed)} onFocus={showFinale} onClick={leave}>
              메인으로 들어가기
            </Link>
            <p {...stylex.props(styles.credit, revealed)}>
              <a href={SOURCES_URL} {...stylex.props(styles.creditLink)}>
                3D 모델·아이콘 출처 (README)
              </a>
            </p>
          </div>
        </section>
      </main>

      {/* 장면이 있을 때만 보이는 꾸밈(따라오는 원). */}
      {/* ref에 함수를 넘깁니다. 이 요소가 붙을 때 followPointer가 불리고, 떼어질 때 그 정리 함수가 불립니다. */}
      {motionOn ? <div ref={followPointer} {...stylex.props(styles.cursor)} aria-hidden="true" /> : null}
      <div {...stylex.props(styles.progress)} aria-hidden="true" />
    </div>
  );
}
