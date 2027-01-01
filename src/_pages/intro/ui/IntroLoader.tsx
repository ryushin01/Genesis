/*
 * 불사조 장면을 받는 동안 화면을 덮는 로딩 화면.
 *
 * 모양·선·색·움직임·시차는 01 쇼핑몰의 첫 방문 인트로 "COURT ZERO"를 StyleX로 옮긴 것입니다(대표 결정, 1.12.0).
 * 원본과 다른 점: 흰 원이 그려지는 정도는 시간이 아니라 실제로 불러온 정도(글꼴 5% + 장면 95%)를 따르고,
 * START 버튼이 있던 육각 틀에는 3초 카운트다운 숫자를 담습니다. 다 세고 다 불러오면 서서히 사라지며 뒤의 장면으로 이어집니다.
 * "연출 건너뛰기"(또는 Escape)는 로딩 화면만 걷고, 장면은 준비되는 대로 뒤에 나타납니다.
 */
'use client';

import * as stylex from '@stylexjs/stylex';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { fonts } from '@/shared/ui/tokens.stylex';

/** 로딩 화면의 이름이자 보이는 문구. 낭독기 알림(IntroExperience)도 같은 문구를 씁니다. */
export const LOADING_LABEL = '불사조를 깨우는 중';

// 카운트다운(초). 모두 센 뒤에 넘어가고, 그때까지 다 불러오지 못했으면 1에서 기다립니다.
const COUNT = 3;
// 다 불러온 뒤 흰 원이 마저 닫히는 시간(ms). 아래 stroke-dashoffset 전환 길이와 같습니다.
const SETTLE_MS = 500;
// 로딩 화면이 서서히 사라지며 뒤의 장면이 드러나는 시간(ms). 아래 overlayExit의 전환 길이와 같습니다.
const EXIT_MS = 900;
// 전체 진행률에서 글꼴이 차지하는 몫(%). 나머지는 모델 받기와 장면 준비입니다.
const FONT_SHARE = 5;

const RED = '#e3141c';
const RED_HOT = '#ff2d2d';
const INK = '#12030a';

const fadeIn = stylex.keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });
const fadeTo45 = stylex.keyframes({ from: { opacity: 0 }, to: { opacity: 0.45 } });
// 0.5초마다 60도씩, 3초에 한 바퀴(대표 결정). 구간마다 천천히 떼고 천천히 멈춰 한 칸씩 도는 것이 보입니다.
const hexTurn = stylex.keyframes({
  '0%': { transform: 'rotate(0deg)' },
  '16.6667%': { transform: 'rotate(60deg)' },
  '33.3333%': { transform: 'rotate(120deg)' },
  '50%': { transform: 'rotate(180deg)' },
  '66.6667%': { transform: 'rotate(240deg)' },
  '83.3333%': { transform: 'rotate(300deg)' },
  '100%': { transform: 'rotate(360deg)' },
});
const fadeUp = stylex.keyframes({
  from: { filter: 'opacity(0)', transform: 'translateY(12px)' },
  to: { filter: 'opacity(1)', transform: 'translateY(0)' },
});
const spin = stylex.keyframes({ to: { transform: 'rotate(360deg)' } });
const spinBack = stylex.keyframes({ to: { transform: 'rotate(-360deg)' } });
const lineIn = stylex.keyframes({
  from: { transform: 'scaleX(0)', opacity: 0 },
  to: { transform: 'scaleX(1)', opacity: 1 },
});
const titleIn = stylex.keyframes({
  from: { filter: 'opacity(0)', letterSpacing: '1.1em' },
  to: { filter: 'opacity(1)', letterSpacing: '0.5em' },
});

const giveUp = stylex.keyframes({ to: { visibility: 'hidden' } });

const styles = stylex.create({
  overlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 4,
    // 서버가 보낸 첫 화면부터 덮으므로, 동작 줄이기 사용자에게는 스크립트를 기다리지 않고 CSS로 숨깁니다.
    display: { default: 'flex', '@media (prefers-reduced-motion: reduce)': 'none' },
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: INK,
    color: '#f7e9e9',
    fontFamily: fonts.display,
  },
  // 스크립트가 끝내 오지 않으면(연결 끊김 등) 12초 뒤 스스로 걷혀 글을 읽을 수 있게 합니다.
  overlayWaiting: {
    animationName: giveUp,
    animationDuration: '1ms',
    animationDelay: '12s',
    animationFillMode: 'forwards',
  },
  // 통째로 옅어지며 뒤의 장면으로 이어집니다. 그동안 뒤의 화면을 바로 누를 수 있게 합니다.
  overlayExit: { opacity: 0, pointerEvents: 'none', transition: 'opacity 0.9s ease-in-out' },
  // 어두운 붉은 벽과 세로줄.
  scene: {
    position: 'absolute',
    inset: 0,
    zIndex: 1,
    backgroundImage:
      'radial-gradient(ellipse 60% 55% at 50% 44%, rgb(120 8 14 / 55%), transparent 70%), repeating-linear-gradient(90deg, rgb(255 255 255 / 2.5%) 0 1px, transparent 1px 38px), linear-gradient(180deg, #2a060b 0%, #170409 62%, #0a0205 100%)',
    animationName: fadeIn,
    animationDuration: '0.7s',
    animationTimingFunction: 'ease-out',
    animationFillMode: 'both',
  },
  // 원근감 있는 마룻바닥 격자.
  floor: {
    position: 'absolute',
    left: '-30%',
    right: '-30%',
    bottom: 0,
    height: '34%',
    transform: 'perspective(380px) rotateX(58deg)',
    transformOrigin: '50% 100%',
    backgroundImage:
      'repeating-linear-gradient(90deg, rgb(227 20 28 / 16%) 0 2px, transparent 2px 84px), repeating-linear-gradient(0deg, rgb(227 20 28 / 10%) 0 2px, transparent 2px 46px), linear-gradient(0deg, rgb(60 6 10 / 80%), rgb(20 3 7 / 20%))',
    maskImage: 'linear-gradient(0deg, #000 30%, transparent)',
  },
  stage: {
    '--s': 'min(88vw, 64vh, 600px)',
    position: 'relative',
    zIndex: 2,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
    gap: 'calc(var(--s) * 0.06)',
  },
  logo: {
    position: 'absolute',
    top: '1.5rem',
    right: '1.5rem',
    width: '36px',
    height: '36px',
    animationName: fadeUp,
    animationDuration: '0.8s',
    animationTimingFunction: 'ease-out',
    animationDelay: '1.4s',
    animationFillMode: 'both',
  },
  rings: { position: 'relative', width: 'var(--s)', height: 'var(--s)' },
  svg: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    overflow: 'visible',
    filter: 'drop-shadow(0 0 6px rgb(227 20 28 / 55%))',
  },
  hatch: {
    opacity: 0,
    animationName: `${fadeTo45}, ${spin}`,
    animationDuration: '1s, 70s',
    animationTimingFunction: 'ease-out, linear',
    animationDelay: '0.2s, 0s',
    animationIterationCount: '1, infinite',
    animationFillMode: 'forwards, none',
  },
  hatchLine: { fill: 'none', stroke: '#8c0f15', strokeWidth: 12, strokeDasharray: '1.7 3.3' },
  thin: {
    fill: 'none',
    stroke: RED,
    strokeWidth: 1,
    opacity: 0,
    animationName: fadeTo45,
    animationDuration: '1s',
    animationTimingFunction: 'ease-out',
    animationDelay: '0.4s',
    animationFillMode: 'forwards',
  },
  arcs160: {
    opacity: 0,
    animationName: `${fadeIn}, ${spinBack}`,
    animationDuration: '0.9s, 16s',
    animationTimingFunction: 'ease-out, linear',
    animationDelay: '0.6s, 0.6s',
    animationIterationCount: '1, infinite',
    animationFillMode: 'forwards, none',
  },
  arcs160Circle: { fill: 'none', stroke: RED, strokeWidth: 2.5, strokeDasharray: '90 20 30 16 230 18 50 20 60 471' },
  // 불러온 만큼 그려지는 흰 원.
  white: (rest: number) => ({
    fill: 'none',
    stroke: '#fff',
    strokeWidth: 2.2,
    strokeDasharray: 1,
    strokeDashoffset: rest,
    transition: 'stroke-dashoffset 0.5s cubic-bezier(0.5, 0, 0.2, 1)',
    filter: 'drop-shadow(0 0 3px rgb(255 255 255 / 60%))',
  }),
  thick: {
    opacity: 0,
    animationName: `${fadeIn}, ${spin}`,
    animationDuration: '0.9s, 9s',
    animationTimingFunction: 'ease-out, linear',
    animationDelay: '0.7s, 0.7s',
    animationIterationCount: '1, infinite',
    animationFillMode: 'forwards, none',
  },
  thickCircle: { fill: 'none', stroke: RED_HOT, strokeWidth: 6, strokeDasharray: '200 30 90 24 160 30 60 30 110 133' },
  line122: {
    fill: 'none',
    stroke: RED,
    strokeWidth: 1.5,
    opacity: 0,
    animationName: fadeIn,
    animationDuration: '0.9s',
    animationTimingFunction: 'ease-out',
    animationDelay: '0.9s',
    animationFillMode: 'forwards',
  },
  inner: {
    opacity: 0,
    animationName: `${fadeIn}, ${spinBack}`,
    animationDuration: '0.9s, 6s',
    animationTimingFunction: 'ease-out, linear',
    animationDelay: '1s, 1s',
    animationIterationCount: '1, infinite',
    animationFillMode: 'forwards, none',
  },
  innerCircle: { fill: 'none', stroke: RED_HOT, strokeWidth: 3.5, strokeDasharray: '120 40 60 30 200 30 90 133.7' },
  // 가운데를 가르는 흰 가로선.
  crossLine: {
    position: 'absolute',
    top: '50%',
    left: '-50vw',
    right: '-50vw',
    maxWidth: '100vw',
    margin: '0 auto',
    height: '1.5px',
    backgroundColor: '#fff',
    boxShadow: '0 0 6px rgb(255 255 255 / 50%)',
    animationName: lineIn,
    animationDuration: '1s',
    animationTimingFunction: 'cubic-bezier(0.5, 0, 0.2, 1)',
    animationDelay: '0.9s',
    animationFillMode: 'both',
  },
  title: {
    position: 'absolute',
    inset: 0,
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    // 원본은 s×0.098. "project"(7자)는 "COURT"보다 넓어 안쪽 원을 넘으므로 줄입니다.
    fontSize: 'calc(var(--s) * 0.08)',
    fontWeight: 600,
    lineHeight: 1.53,
    letterSpacing: '0.5em',
    textShadow: '0 0 12px rgb(255 120 120 / 25%)',
    animationName: titleIn,
    animationDuration: '1.3s',
    animationTimingFunction: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
    animationDelay: '0.7s',
    animationFillMode: 'both',
  },
  // 자간이 마지막 글자 뒤에도 붙어 가운데에서 어긋나므로 그만큼 되돌립니다.
  titleLine: { paddingLeft: '0.5em' },
  // 원 위·아래의 짧은 흰 선.
  dash: {
    position: 'absolute',
    left: '50%',
    width: 'calc(var(--s) * 0.072)',
    height: '2px',
    marginLeft: 'calc(var(--s) * -0.036)',
    backgroundColor: '#fff',
    opacity: 0,
    animationName: fadeIn,
    animationDuration: '0.6s',
    animationTimingFunction: 'ease-out',
    animationDelay: '1.3s',
    animationFillMode: 'forwards',
  },
  dashTop: { top: 'calc(50% - var(--s) * 0.245)' },
  dashBottom: { top: 'calc(50% + var(--s) * 0.245)' },
  // 모서리가 깎인 육각 틀(원본의 START 자리).
  // 안에는 카운트다운 숫자만 둡니다(대표 결정: 문구는 없앰).
  badge: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    // 숫자 하나만 들어가므로 좌우가 비지 않게 정육각형으로 둡니다(너비 = 높이 × 2/√3, 대표 결정).
    width: '3.175rem',
    height: '2.75rem',
    color: '#fff',
    fontSize: '1.0925rem',
    fontWeight: 700,
    fontFamily: fonts.mono,
    animationName: fadeUp,
    // 카운트다운의 3이 처음부터 보이도록 원본(1.6초 뒤)과 달리 바로 나타납니다.
    animationDuration: '0.5s',
    animationTimingFunction: 'ease-out',
    animationDelay: '0s',
    animationFillMode: 'both',
  },
  // 숫자는 그대로 두고 틀만 돕니다. 다 불러오지 못해 1에서 기다리는 동안에도 이어서 돕니다.
  badgeFrame: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    overflow: 'visible',
    animationName: hexTurn,
    animationDuration: '3s',
    animationTimingFunction: 'cubic-bezier(0.65, 0, 0.35, 1)',
    animationIterationCount: 'infinite',
  },
  badgePath: { fill: 'none', stroke: RED, strokeWidth: 1.5, vectorEffect: 'non-scaling-stroke' },
  // 원본의 아래 링크 줄: 무대 너비에 맞춘 왼쪽 자리.
  links: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: '2rem',
    display: 'flex',
    // 낮은 화면(가로로 든 휴대폰)에서는 육각 틀과 겹치므로 왼쪽 끝으로 옮깁니다.
    paddingLeft: { default: 'max(1.5rem, calc(50vw - var(--s) * 0.5))', '@media (max-height: 500px)': '1.5rem' },
    animationName: fadeUp,
    animationDuration: '0.8s',
    animationTimingFunction: 'ease-out',
    animationDelay: '1.9s',
    animationFillMode: 'both',
  },
  link: {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: '2.75rem',
    padding: '0 0.25rem',
    borderStyle: 'none',
    backgroundColor: 'transparent',
    color: { default: '#fff', ':hover': RED_HOT },
    fontFamily: 'inherit',
    fontSize: '0.8rem',
    fontWeight: 700,
    letterSpacing: '0.14em',
    cursor: 'pointer',
    outline: { default: null, ':focus-visible': '2px solid #fff' },
    outlineOffset: { default: null, ':focus-visible': '4px' },
  },
});

/**
 * @param waiting 스크립트가 아직 켜지지 않아 서버가 보낸 그대로인지
 * @param percent 장면을 불러온 정도(0~100)
 * @param ready 장면이 그릴 준비를 마쳤는지
 * @param onDone 로딩 화면이 다 사라졌거나 건너뛰기·Escape로 로딩 화면을 치울 때
 */
type IntroLoaderProps = { waiting: boolean; percent: number; ready: boolean; onDone: () => void };

export function IntroLoader({ waiting, percent, ready, onDone }: IntroLoaderProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [left, setLeft] = useState(COUNT);
  const shownAt = useRef(0);
  const done = ready && fontsReady;
  // 99에서 멈춰 두고 100은 정말 다 끝났을 때만 씁니다.
  const value = done ? 100 : Math.min(99, Math.round((percent * (100 - FONT_SHARE)) / 100) + (fontsReady ? FONT_SHARE : 0));

  const close = useEffectEvent(onDone);

  useEffect(() => {
    // 등장 연출은 스크립트가 켜지기 전, 처음 그려질 때 이미 시작했습니다. 그만큼 앞당겨 세어 연출이 끝난 뒤 더 기다리지 않게 합니다.
    const played = overlayRef.current?.getAnimations?.({ subtree: true })[0]?.currentTime;
    shownAt.current = performance.now() - (typeof played === 'number' ? played : 0);
    // 3 → 2 → 1. 이미 지난 시간만큼 앞당깁니다.
    const counting = Array.from({ length: COUNT - 1 }, (_, index) =>
      setTimeout(() => setLeft(COUNT - 1 - index), (index + 1) * 1000 - (performance.now() - shownAt.current)),
    );
    let gone = false;
    // 글꼴 API가 없는 환경(시험용 DOM 등)에서는 기다리지 않습니다.
    void Promise.resolve(document.fonts?.ready).then(() => {
      if (!gone) setFontsReady(true);
    });
    const listening = new AbortController();
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') close();
      },
      { signal: listening.signal },
    );
    return () => {
      gone = true;
      for (const timer of counting) clearTimeout(timer);
      listening.abort();
    };
  }, []);

  // 다 불러오면: 카운트다운이 끝나고 원이 닫힌 것을 보여 준 뒤 서서히 사라지고, 끝나면 치웁니다.
  useEffect(() => {
    if (!done) return;
    let timer = setTimeout(
      () => {
        setExiting(true);
        timer = setTimeout(close, EXIT_MS);
      },
      Math.max(SETTLE_MS, COUNT * 1000 - (performance.now() - shownAt.current)),
    );
    return () => clearTimeout(timer);
  }, [done]);

  return (
    // 덮는 동안 본문은 inert라 이 화면이 유일한 내용입니다. 이름 있는 영역(region)으로 두어 낭독기가 찾을 수 있게 합니다.
    <div
      ref={overlayRef}
      {...stylex.props(styles.overlay, waiting && styles.overlayWaiting, exiting && styles.overlayExit)}
      role="region"
      aria-label={LOADING_LABEL}
      data-loader={exiting ? 'exit' : 'on'}
    >
      {/* 스크립트를 끈 브라우저에서는 걷을 방법이 없으므로 처음부터 숨깁니다. */}
      <noscript>
        <style>{'[data-loader]{display:none!important}'}</style>
      </noscript>
      <div {...stylex.props(styles.scene)} aria-hidden="true">
        <div {...stylex.props(styles.floor)} />
      </div>
      <div {...stylex.props(styles.stage)}>
        <img
          src="/brand/logo.webp"
          srcSet="/brand/logo-40.webp 1x, /brand/logo.webp 3x"
          alt=""
          width={36}
          height={36}
          {...stylex.props(styles.logo)}
        />
        <div {...stylex.props(styles.rings)} aria-hidden="true">
          <svg {...stylex.props(styles.svg)} viewBox="-200 -200 400 400" focusable="false">
            <g {...stylex.props(styles.hatch)}>
              <circle {...stylex.props(styles.hatchLine)} r="186" pathLength="1170" />
            </g>
            <circle {...stylex.props(styles.thin)} r="172" />
            <g {...stylex.props(styles.arcs160)}>
              <circle {...stylex.props(styles.arcs160Circle)} r="160" pathLength="1005" />
            </g>
            <circle {...stylex.props(styles.white((100 - value) / 100))} r="150" pathLength="1" />
            <g {...stylex.props(styles.thick)}>
              <circle {...stylex.props(styles.thickCircle)} r="138" pathLength="867" />
            </g>
            <circle {...stylex.props(styles.line122)} r="122" />
            <g {...stylex.props(styles.inner)}>
              <circle {...stylex.props(styles.innerCircle)} r="112" pathLength="703.7" />
            </g>
          </svg>
          <div {...stylex.props(styles.crossLine)} />
          <span {...stylex.props(styles.dash, styles.dashTop)} />
          <span {...stylex.props(styles.dash, styles.dashBottom)} />
          <p {...stylex.props(styles.title)} lang="en">
            <span {...stylex.props(styles.titleLine)}>project</span>
            <span {...stylex.props(styles.titleLine)}>zero</span>
          </p>
        </div>
        <div
          {...stylex.props(styles.badge)}
          role="progressbar"
          aria-label={LOADING_LABEL}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={value}
        >
          <svg {...stylex.props(styles.badgeFrame)} viewBox="0 0 200 173.2" aria-hidden="true" focusable="false">
            <path {...stylex.props(styles.badgePath)} d="M50 0 H150 L200 86.6 L150 173.2 H50 L0 86.6 Z" />
          </svg>
          <span>{left}</span>
        </div>
        <div {...stylex.props(styles.links)}>
          <button type="button" {...stylex.props(styles.link)} onClick={onDone}>
            연출 건너뛰기
          </button>
        </div>
      </div>
    </div>
  );
}
