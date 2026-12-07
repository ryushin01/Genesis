// 메인 화면의 전체 화면 메뉴.
//
// 네이티브 <dialog> 요소를 씁니다. showModal()로 열면 브라우저가 알아서 ① 초점을 메뉴 안에 가두고 ② Esc로 닫고
// ③ 뒤의 화면을 못 누르게 하고 ④ 닫히면 초점을 열었던 버튼으로 돌려놓습니다. 직접 만들면 틀리기 쉬운 접근성 동작입니다.
// 버튼을 누르는 동작(onClick)이 있어 클라이언트 컴포넌트('use client')입니다.
'use client';

import * as stylex from '@stylexjs/stylex';
import Link from 'next/link';
// type MouseEvent: 클릭 이벤트의 타입만 가져옵니다(type을 붙이면 번들에 들어가지 않음). useRef: DOM 요소를 붙잡아 두는 훅.
import { type MouseEvent, useRef } from 'react';
import { SHOW_ARCHIVE } from '@/shared/config';
import { invertedTheme } from '@/shared/ui';
import { colors, fonts, fontSizes, space } from '@/shared/ui/tokens.stylex';

const styles = stylex.create({
  /*
   * 메뉴 버튼. 화면 아래 가운데에 고정됩니다.
   * 흰 버튼을 mix-blend-mode: difference(차이 혼합)로 얹어, 흰 바탕 위에서는 검게·검은 바탕 위에서는 희게 보입니다.
   * 구역마다 바탕색이 달라도 버튼 색을 따로 바꿀 필요가 없습니다.
   */
  trigger: {
    position: 'fixed',
    // left: 50% + translateX(-50%): 가로 가운데 정렬의 정석(왼쪽 끝을 가운데로 보낸 뒤 자기 너비의 절반만큼 되돌림).
    left: '50%',
    bottom: '12px',
    zIndex: 20,
    display: 'flex',
    alignItems: 'center',
    gap: '18px',
    // 누르기 쉬운 크기(48px). WCAG는 24px 이상, 권장 44px입니다.
    minHeight: space.tapLarge,
    padding: '0 22px',
    borderWidth: 0,
    borderStyle: 'none',
    backgroundColor: colors.background,
    color: colors.foreground,
    fontFamily: fonts.mono,
    fontSize: fontSizes.ui,
    textTransform: 'uppercase',
    transform: 'translateX(-50%)',
    mixBlendMode: 'difference',
    cursor: 'pointer',
    // 키보드로 왔을 때만(:focus-visible) 초점 외곽선을 보여 줍니다. default: null은 "평소에는 지정하지 않음"입니다.
    outline: { default: null, ':focus-visible': `${space.focusRing} solid ${colors.background}` },
    outlineOffset: { default: null, ':focus-visible': '3px' },
  },
  dots: {
    letterSpacing: '0.1em',
  },
  /* 메뉴 대화상자. 브라우저 기본 모양(가운데 작은 상자)을 지우고 화면 전체를 덮습니다. */
  dialog: {
    width: '100%',
    maxWidth: 'none',
    height: '100%',
    maxHeight: 'none',
    margin: 0,
    padding: 'clamp(24px, 6vw, 72px)',
    borderWidth: 0,
    borderStyle: 'none',
    backgroundColor: colors.background,
    color: colors.foreground,
    // ':is([open])': 열려 있을 때만 적용합니다. 닫힌 <dialog>는 브라우저가 display: none으로 숨기는데,
    // display를 항상 flex로 두면 닫혀도 보이게 됩니다. 그래서 열렸을 때만 flex로 바꿉니다.
    display: { default: null, ':is([open])': 'flex' },
    flexDirection: { default: null, ':is([open])': 'column' },
    justifyContent: { default: null, ':is([open])': 'space-between' },
  },
  // 목록 위아래의 1px 선(편집 디자인의 괘선).
  list: {
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colors.foreground,
  },
  item: {
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colors.foreground,
  },
  // 메뉴 항목 하나. 화면 너비에 따라 글자 크기가 3rem~8rem 사이에서 변합니다(clamp(최소, 기준, 최대)).
  link: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '0.5em',
    padding: '0.14em 0',
    fontSize: 'clamp(3rem, 10vw, 8rem)',
    fontWeight: 900,
    letterSpacing: '-0.05em',
    textDecoration: 'none',
    // 마우스를 올리면 바탕색과 글자색을 맞바꿉니다.
    backgroundColor: { default: null, ':hover': colors.foreground },
    color: { default: null, ':hover': colors.background },
  },
  // 외곽선을 안쪽(-3px)으로 그립니다. 항목이 화면 너비를 꽉 채워 바깥에 그리면 잘리기 때문입니다.
  focusInset: {
    outline: { default: null, ':focus-visible': `${space.focusRing} solid ${colors.foreground}` },
    outlineOffset: { default: null, ':focus-visible': '-3px' },
  },
  // 항목 앞의 점(∙, ∙∙, ∙∙∙). 폭을 고정해 뒤의 글자가 같은 자리에서 시작합니다.
  number: {
    width: '2.2em',
    fontFamily: fonts.mono,
    fontSize: '18px',
    fontWeight: 400,
    letterSpacing: 0,
  },
  close: {
    alignSelf: 'center',
    minHeight: space.tapLarge,
    padding: '0 28px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colors.foreground,
    backgroundColor: 'transparent',
    color: colors.foreground,
    fontFamily: fonts.mono,
    fontSize: fontSizes.ui,
    cursor: 'pointer',
  },
});

/** 메뉴가 데려다주는 메인 화면의 구역. href의 #뒤는 MainPage에 있는 <section id>와 같아야 합니다. */
const SECTIONS = [
  { href: '#prologue', label: '서사' },
  { href: '#structure', label: '구조' },
  // 기록 보관소를 숨긴 동안에는 메뉴에서도 뺍니다. 전개(...)에 빈 배열을 주면 아무것도 더하지 않습니다.
  ...(SHOW_ARCHIVE ? [{ href: '#archive', label: '기록' }] : []),
];

/** 메뉴 버튼과 대화상자. */
export function SiteMenu() {
  // 대화상자 요소를 가리킬 ref. 화면이 그려진 뒤 dialogRef.current에 실제 <dialog>가 들어옵니다.
  const dialogRef = useRef<HTMLDialogElement>(null);
  // ?.(옵셔널 체이닝): 아직 요소가 없으면(null) 아무것도 하지 않습니다.
  const close = () => dialogRef.current?.close();
  /**
   * 메뉴에서 구역 링크를 눌렀을 때.
   * 대화상자는 닫히면서 초점을 메뉴 버튼으로 돌려놓습니다. 그러면 키보드 사용자가 Tab을 눌렀을 때 옮겨 간 구역이 아니라
   * 메뉴 버튼 다음부터 이어집니다. 그래서 닫은 뒤 초점을 그 구역으로 옮깁니다.
   * 주소의 #과 스크롤은 링크의 기본 동작이 그대로 맡으므로 막지 않습니다(preventDefault 없음).
   */
  const goToSection = (event: MouseEvent<HTMLAnchorElement>) => {
    // event.currentTarget.hash는 "#archive" 같은 글자입니다. 맨 앞의 #을 떼고 그 id의 요소를 찾습니다.
    const section = document.getElementById(event.currentTarget.hash.slice(1));
    close();
    // 스크롤은 링크가 하므로 초점만 옮깁니다(preventScroll). 구역에는 tabIndex={-1}이 있어 초점을 받을 수 있습니다.
    section?.focus({ preventScroll: true });
  };

  return (
    <>
      {/* aria-haspopup="dialog": 이 버튼이 대화상자를 연다는 것을 화면 낭독기에 알립니다. */}
      {/* showModal(): 뒤 화면을 막는 "모달"로 엽니다(show()는 막지 않는 일반 대화상자). */}
      <button type="button" {...stylex.props(styles.trigger)} aria-haspopup="dialog" onClick={() => dialogRef.current?.showModal()}>
        <span lang="en">Menu</span>
        {/* 점 두 개는 꾸밈이라 낭독기에 읽히지 않게 숨깁니다(aria-hidden). */}
        <span {...stylex.props(styles.dots)} aria-hidden="true">
          ••
        </span>
      </button>

      {/* aria-label: 화면에 제목 글자가 없는 대화상자에 낭독기가 읽을 이름을 줍니다. 메뉴는 검은 바탕이라 반전 테마를 붙입니다. */}
      <dialog ref={dialogRef} {...stylex.props(invertedTheme, styles.dialog)} aria-label="사이트 메뉴">
        <nav aria-label="주요 메뉴">
          {/* 순서가 있는 목록(<ol>). 낭독기가 "4개 중 1번째"처럼 읽어 줍니다. */}
          <ol {...stylex.props(styles.list)}>
            {/* 배열을 화면으로: map으로 항목마다 <li>를 만듭니다. key는 React가 항목을 구별하는 이름표(여기서는 고유한 href). */}
            {SECTIONS.map((item, index) => (
              <li key={item.href} {...stylex.props(styles.item)}>
                <a href={item.href} {...stylex.props(styles.link, styles.focusInset)} onClick={goToSection}>
                  <span {...stylex.props(styles.number)} aria-hidden="true">
                    {/* '∙'.repeat(n): 점을 n번 되풀이한 글자. 첫 항목은 ∙, 둘째는 ∙∙. */}
                    {'∙'.repeat(index + 1)}
                  </span>
                  {item.label}
                </a>
              </li>
            ))}
            <li {...stylex.props(styles.item)}>
              {/* 다른 화면(인트로)으로 가는 항목은 next/link를 씁니다. 페이지를 새로 받지 않고 화면만 바꿉니다. */}
              <Link href="/" {...stylex.props(styles.link, styles.focusInset)}>
                <span {...stylex.props(styles.number)} aria-hidden="true">
                  ○
                </span>
                인트로
              </Link>
            </li>
          </ol>
        </nav>
        <button type="button" {...stylex.props(styles.close, styles.focusInset)} onClick={close}>
          닫기
        </button>
      </dialog>
    </>
  );
}
