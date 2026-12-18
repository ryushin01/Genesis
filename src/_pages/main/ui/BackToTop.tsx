// 메인 화면의 '맨 위로' 버튼(#101, 디자인 A안).
//
// 첫 화면 높이만큼 내려가면 오른쪽 아래에 나타나고, 누르면 맨 위로 가면서 초점을 본문 시작(<main id="content">)으로 옮깁니다.
// 맨 위에서는 아예 그리지 않아 보이지도 Tab 순서에 걸리지도 않습니다(투명도만으로 숨기지 않음).
// 스크롤 위치를 읽어야 해서 클라이언트 컴포넌트입니다. MainPage(서버 컴포넌트)에서 이 작은 조각만 브라우저로 갑니다.
'use client';

import * as stylex from '@stylexjs/stylex';
import { useSyncExternalStore } from 'react';
import { VisuallyHidden } from '@/shared/ui';
import { colors, fonts, fontSizes, space } from '@/shared/ui/tokens.stylex';

const styles = stylex.create({
  /*
   * 메뉴 버튼(SiteMenu의 trigger)과 같은 부품 언어: 흰 버튼 + mix-blend-mode: difference로 바탕과 반대색이 됩니다.
   * 메뉴와 같은 기준선(bottom 12px)의 오른쪽 구석에 둡니다.
   */
  button: {
    position: 'fixed',
    right: space.gutter,
    // 360px보다 좁으면 가운데 메뉴와 겹칠 수 있어 위로 올립니다. 맨 아래에서는 바닥글 저작권 글자가
    // 화면 아래 85~103px(바닥글 아래 여백 84px + 글자 줄 18px)에 오므로, 메뉴(12~60px)와 그 글자를 모두 넘는 112px에 둡니다(#101 QA).
    bottom: { default: '12px', '@media (max-width: 359px)': '112px' },
    zIndex: 20,
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    // 누르기 쉬운 크기(48px). WCAG 기준 24px, 권장 44px보다 큽니다.
    minWidth: space.tapLarge,
    minHeight: space.tapLarge,
    padding: '0 14px',
    borderWidth: 0,
    borderStyle: 'none',
    backgroundColor: colors.background,
    color: colors.foreground,
    fontFamily: fonts.mono,
    fontSize: fontSizes.ui,
    textTransform: 'uppercase',
    mixBlendMode: 'difference',
    cursor: 'pointer',
    // 키보드로 왔을 때만 외곽선을 보입니다. difference 덕분에 외곽선도 바탕의 반대색이 됩니다.
    outline: { default: null, ':focus-visible': `${space.focusRing} solid ${colors.background}` },
    outlineOffset: { default: null, ':focus-visible': '3px' },
  },
});

/** 스크롤·창 크기가 바뀔 때 다시 읽도록 구독합니다. passive: 스크롤을 막지 않는다고 브라우저에 알려 스크롤이 버벅이지 않게 합니다. */
function subscribe(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true });
  window.addEventListener('resize', onChange);
  return () => {
    window.removeEventListener('scroll', onChange);
    window.removeEventListener('resize', onChange);
  };
}

// 첫 화면 높이 이상 내려갔는지. 불리언을 돌려주므로 값이 바뀔 때(경계를 넘을 때)만 다시 그립니다.
const isPastFirstScreen = () => window.scrollY >= window.innerHeight;
// 서버에서 HTML을 만들 때와 하이드레이션 중에는 맨 위로 보고 그리지 않습니다(서버·브라우저 화면이 같아야 함).
const serverSnapshot = () => false;

/**
 * 버튼이 화면에서 빠질 때 초점이 body로 떨어지지 않게 합니다(#103).
 * PageUp·Home 키로 첫 화면까지 올라가면 버튼이 사라지는데, 그때 초점이 버튼에 있었을 때만 본문 시작으로 옮깁니다.
 * 마우스·터치로 스크롤해 버튼에 초점이 없었다면 초점을 건드리지 않습니다.
 */
function keepFocusOnRemove(node: HTMLButtonElement) {
  // 모듈 수준 함수라 다시 그려도 ref가 바뀌지 않아, 정리 함수는 버튼이 실제로 빠질 때만 불립니다.
  return () => {
    // React 19 ref 정리 함수는 DOM에서 떼기 전에 불리므로 아직 이 버튼이 활성 요소입니다.
    if (document.activeElement === node) document.getElementById('content')?.focus({ preventScroll: true });
  };
}

/** '맨 위로' 버튼. 맨 위에서는 아무것도 그리지 않습니다. */
export function BackToTop() {
  const visible = useSyncExternalStore(subscribe, isPastFirstScreen, serverSnapshot);

  const goToTop = () => {
    // 동작 줄이기를 켠 사용자에게는 부드러운 스크롤 없이 바로 옮깁니다.
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' });
    // 본문 바로가기와 같은 도착점으로 초점을 옮겨 낭독기가 본문 시작부터 읽게 합니다. 스크롤은 위에서 하므로 preventScroll.
    document.getElementById('content')?.focus({ preventScroll: true });
  };

  if (!visible) return null;

  return (
    <button type="button" ref={keepFocusOnRemove} {...stylex.props(styles.button)} onClick={goToTop}>
      {/* 낭독기 이름은 "맨 위로 Top". 보이는 글자 Top을 이름에 포함합니다(WCAG 2.5.3). 화살표는 꾸밈이라 숨깁니다. */}
      <VisuallyHidden>맨 위로</VisuallyHidden>
      <span aria-hidden="true">↑</span>
      <span lang="en">Top</span>
    </button>
  );
}
