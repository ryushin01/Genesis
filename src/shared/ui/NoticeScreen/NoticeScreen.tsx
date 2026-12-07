// 안내 화면: 없는 주소(404)·오류처럼 "한 가지를 알리고 갈 곳을 주는" 화면의 공용 부품.
// 메인 화면 맺음 구역(큰 글자, 고정폭 링크)의 흑백 편집 디자인을 따릅니다. Storybook에서 따로 볼 수 있습니다.
import * as stylex from '@stylexjs/stylex';
// ReactNode: 화면에 그릴 수 있는 모든 것(글자, 요소, 배열, null…)의 타입.
import type { ComponentProps, ReactNode } from 'react';
import { colors, fonts, fontSizes, space } from '../tokens.stylex';

const styles = stylex.create({
  // 화면 전체를 차지하고 내용을 가운데에 모읍니다.
  screen: {
    display: 'grid',
    placeContent: 'center',
    justifyItems: 'center',
    gap: '24px',
    minHeight: '100svh',
    padding: 'clamp(80px, 14vh, 140px) 20px',
    backgroundColor: colors.background,
    color: colors.foreground,
    textAlign: 'center',
  },
  label: {
    fontFamily: fonts.mono,
    fontSize: fontSizes.label,
    fontWeight: 700,
    textTransform: 'uppercase',
  },
  // 크게 보이는 장식 글자(404).
  mark: {
    fontSize: 'clamp(7rem, 26vw, 22rem)',
    fontWeight: 900,
    lineHeight: 0.85,
    letterSpacing: '-0.04em',
  },
  title: {
    fontSize: 'clamp(1.5rem, 3.6vw, 3rem)',
    fontWeight: 800,
    letterSpacing: '-0.04em',
  },
  description: {
    maxWidth: '34em',
    fontFamily: fonts.mono,
    fontSize: fontSizes.body,
    lineHeight: 1.55,
    color: colors.muted,
  },
  actions: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: '12px 28px',
  },
  // 링크와 버튼이 함께 쓰는 모양(메인 맺음 구역의 링크, 메뉴의 닫기 버튼과 같음). 누르기 쉬운 높이와 키보드 초점 외곽선을 줍니다.
  action: {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: space.tap,
    fontFamily: fonts.mono,
    fontSize: fontSizes.body,
    color: 'inherit',
    outline: {
      default: null,
      ':focus-visible': `${space.focusRing} solid ${colors.foreground}`,
    },
    outlineOffset: {
      default: null,
      ':focus-visible': '3px',
    },
  },
  link: {
    textUnderlineOffset: '4px',
  },
  button: {
    padding: '0 24px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'currentcolor',
    backgroundColor: 'transparent',
    cursor: 'pointer',
  },
});

/** NoticeScreen이 받는 속성(props). */
export interface NoticeScreenProps {
  /** 제목 위의 작은 영문 라벨(예: "Not found"). */
  label: string;
  /** 크게 보이는 장식 글자(예: "404"). 제목이 같은 뜻을 말하므로 보조기기에는 읽히지 않습니다. ?는 없어도 된다는 뜻입니다. */
  mark?: string;
  title: string;
  description: ReactNode;
  /** 갈 곳(NoticeLink)이나 할 일(NoticeButton). children은 태그 사이에 넣은 내용입니다. */
  children: ReactNode;
}

/** 안내 화면. 매개변수 자리의 { label, mark, … }는 props 객체를 구조 분해해 바로 변수로 받는 문법입니다. */
export function NoticeScreen({ label, mark, title, description, children }: NoticeScreenProps) {
  return (
    <main {...stylex.props(styles.screen)}>
      <p {...stylex.props(styles.label)} lang="en">
        {label}
      </p>
      {/* mark를 줬을 때만 그립니다. 꾸밈이라 낭독기에 숨깁니다. */}
      {mark ? (
        <p {...stylex.props(styles.mark)} aria-hidden="true">
          {mark}
        </p>
      ) : null}
      {/* 화면마다 <h1>은 하나. 낭독기 사용자는 제목으로 화면을 파악합니다. */}
      <h1 {...stylex.props(styles.title)}>{title}</h1>
      <p {...stylex.props(styles.description)}>{description}</p>
      <div {...stylex.props(styles.actions)}>{children}</div>
    </main>
  );
}

/**
 * 안내 화면의 갈 곳 링크. 페이지를 새로 받는 일반 링크(<a>)입니다.
 * { children, ...props }: children만 꺼내고 나머지 속성은 props에 모읍니다(나머지 문법).
 * StyleX는 ".actions a" 같은 자식 선택자를 쓰지 않으므로 모양을 링크에 직접 붙이는 부품으로 만들었습니다.
 */
export function NoticeLink({ children, ...props }: Omit<ComponentProps<'a'>, 'className' | 'style'>) {
  return (
    <a {...props} {...stylex.props(styles.action, styles.link)}>
      {children}
    </a>
  );
}

/** 안내 화면의 할 일 버튼. type은 항상 button이라 받지 않습니다(Omit으로 뺌). */
export function NoticeButton(props: Omit<ComponentProps<'button'>, 'className' | 'style' | 'type'>) {
  return <button type="button" {...props} {...stylex.props(styles.action, styles.button)} />;
}
