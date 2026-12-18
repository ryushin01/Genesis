// 메인 화면의 구역 진행 점(#107, 디자인 A안).
//
// 위 가운데에 구역 수만큼 점을 가로로 두고, 화면을 가장 많이 차지한 구역의 점을 크게 채워 "지금 여기"를 알립니다.
// 점은 <a href="#구역">이라 자바스크립트가 없어도 이동하고, 스크립트는 현재 구역 판정과 초점 옮기기만 맡습니다.
// 스크롤 위치를 봐야 해서 클라이언트 컴포넌트입니다. MainPage(서버 컴포넌트)에서 이 작은 조각만 브라우저로 갑니다.
'use client';

import * as stylex from '@stylexjs/stylex';
import { type MouseEvent, useEffect, useState } from 'react';
import { SHOW_ARCHIVE } from '@/shared/config';
import { VisuallyHidden } from '@/shared/ui';
import { colors, space } from '@/shared/ui/tokens.stylex';

const styles = stylex.create({
  /*
   * 메뉴·맨 위로와 같은 부품 언어: 흰 점 + mix-blend-mode: difference로 흰 바탕에서는 검게, 검은 바탕에서는 희게 보입니다.
   * 아래 가운데 메뉴와 짝이 되도록 위 가운데에 둡니다(left 50% + translateX(-50%)로 가로 가운데).
   */
  nav: {
    position: 'fixed',
    top: '6px',
    left: '50%',
    zIndex: 20,
    transform: 'translateX(-50%)',
    mixBlendMode: 'difference',
  },
  list: {
    display: 'flex',
  },
  // 누르는 영역은 44×44px(space.tap)로 두고 점 그림은 그 가운데에 작게 그립니다.
  link: {
    display: 'grid',
    placeItems: 'center',
    width: space.tap,
    height: space.tap,
    // 초점 외곽선은 링크 안쪽(-6px)에 그려 이웃 점의 외곽선과 겹치지 않게 합니다. difference 덕분에 바탕의 반대색이 됩니다.
    outline: { default: null, ':focus-visible': `${space.focusRing} solid ${colors.background}` },
    outlineOffset: { default: null, ':focus-visible': '-6px' },
  },
  // 다른 구역: 7px 테두리만 있는 빈 원.
  dot: {
    width: '7px',
    height: '7px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colors.background,
    borderRadius: '50%',
  },
  // 지금 구역: 12px 채운 원. 색이 아니라 크기·채움으로도 구분합니다(WCAG 1.4.1). 바뀔 때 전환 애니메이션은 두지 않습니다.
  dotCurrent: {
    width: '12px',
    height: '12px',
    backgroundColor: colors.background,
  },
});

/** 점이 가리키는 구역(위에서 아래 순서). id는 MainPage의 <section id>와 같아야 합니다. 기록 보관소는 공개할 때만 넣습니다. */
const SECTIONS = [
  { id: 'opening', label: '처음' },
  { id: 'prologue', label: '서사' },
  { id: 'structure', label: '구조' },
  ...(SHOW_ARCHIVE ? [{ id: 'archive', label: '기록' }] : []),
  { id: 'closing', label: '맺음' },
];

/**
 * 관찰자가 알려 줄 보이는 비율의 눈금(0, 0.01 … 1). 서사 구역은 화면 세 개(300svh) 길이라
 * 눈금이 성기면 보이는 높이가 늦게 갱신되므로 1% 간격으로 촘촘히 둡니다.
 */
const THRESHOLDS = Array.from({ length: 101 }, (_, index) => index / 100);

/** 구역 진행 점. */
export function SectionProgress() {
  // 정적 HTML(서버)과 첫 하이드레이션은 '처음'이 현재 구역입니다.
  const [currentId, setCurrentId] = useState(SECTIONS[0].id);

  useEffect(() => {
    // IntersectionObserver가 없는 오래된 브라우저(와 테스트 환경)에서는 판정 없이 '처음' 표시와 링크 이동만 둡니다.
    if (typeof IntersectionObserver === 'undefined') return;
    // 구역마다 "지금 화면에 보이는 높이(px)"를 기억합니다. 관찰자는 바뀐 구역만 알려 주기 때문입니다.
    const visibleHeights = new Map<string, number>();
    // 스크롤 이벤트를 직접 듣지 않고 IntersectionObserver로 보이는 정도가 바뀔 때만 다시 판정합니다.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visibleHeights.set(entry.target.id, entry.isIntersecting ? entry.intersectionRect.height : 0);
        // 구역 자신의 보이는 비율이 아니라 화면을 차지한 높이로 고릅니다(긴 서사 구역이 짧은 구역에 밀리지 않게).
        // 위에서부터 보며 "더 클 때만" 바꾸므로 높이가 같으면 위쪽 구역이 남습니다.
        let best = { id: '', height: 0 };
        for (const { id } of SECTIONS) {
          const height = visibleHeights.get(id) ?? 0;
          if (height > best.height) best = { id, height };
        }
        // 아무 구역도 보이지 않으면(바닥글만 보이는 순간 등) 앞의 판정을 그대로 둡니다.
        if (best.id) setCurrentId(best.id);
      },
      { threshold: THRESHOLDS },
    );
    for (const { id } of SECTIONS) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

  /** 점을 눌렀을 때: 스크롤과 주소의 #은 링크 기본 동작에 맡기고, 다음 Tab이 그 구역부터 이어지게 초점만 옮깁니다(메뉴와 같은 방식). */
  const focusSection = (event: MouseEvent<HTMLAnchorElement>) => {
    document.getElementById(event.currentTarget.hash.slice(1))?.focus({ preventScroll: true });
  };

  return (
    <nav aria-label="구역 진행" {...stylex.props(styles.nav)}>
      {/* 구역에는 순서가 있으므로 <ol>입니다. 낭독기가 "4개 중 2번째"처럼 읽어 줍니다. */}
      <ol {...stylex.props(styles.list)}>
        {SECTIONS.map(({ id, label }) => {
          const isCurrent = id === currentId;
          return (
            <li key={id}>
              {/* aria-current="true": 같은 페이지 안에서 지금 보고 있는 구역임을 낭독기에 알립니다. 아닐 때는 속성을 빼야 합니다(undefined). */}
              <a href={`#${id}`} aria-current={isCurrent ? 'true' : undefined} {...stylex.props(styles.link)} onClick={focusSection}>
                {/* 점만 보이므로 구역 이름은 보이지 않는 글자로 둡니다(새 한글이 화면에 그려지지 않아 글꼴과 무관). */}
                <VisuallyHidden>{label}</VisuallyHidden>
                <span aria-hidden="true" {...stylex.props(styles.dot, isCurrent && styles.dotCurrent)} />
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
