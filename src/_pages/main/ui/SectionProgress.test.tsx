// 구역 진행 점의 컴포넌트 테스트(#107).
// jsdom에는 IntersectionObserver가 없으므로 대역을 넣고, "구역이 화면에 얼마나 보이는지"를 테스트가 직접 알려 줍니다.
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SectionProgress } from './SectionProgress';

/** 만들어진 관찰자들. 테스트가 마지막 것의 콜백을 불러 스크롤을 흉내 냅니다. */
const observers: FakeObserver[] = [];

class FakeObserver implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin = '0px';
  readonly scrollMargin = '0px';
  readonly thresholds: readonly number[] = [];
  readonly callback: IntersectionObserverCallback;
  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    observers.push(this);
  }
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  takeRecords = () => [];
}

/** 높이만 의미 있는 사각형(관찰 결과의 intersectionRect 자리). */
const rect = (height: number): DOMRectReadOnly => ({
  x: 0,
  y: 0,
  top: 0,
  left: 0,
  right: 0,
  bottom: height,
  width: 0,
  height,
  toJSON: () => ({}),
});

/** 구역 id마다 화면에 보이는 높이(px)를 알려 줍니다. 0이면 화면 밖입니다. */
function showHeights(heights: Record<string, number>) {
  const entries = Object.entries(heights).map(([id, height]) => {
    const target = document.getElementById(id);
    if (!target) throw new Error(`#${id} 구역이 없습니다`);
    const entry: IntersectionObserverEntry = {
      target,
      isIntersecting: height > 0,
      intersectionRect: rect(height),
      boundingClientRect: rect(height),
      intersectionRatio: height > 0 ? 1 : 0,
      rootBounds: null,
      time: 0,
    };
    return entry;
  });
  const observer = observers.at(-1);
  if (!observer) throw new Error('관찰자가 만들어지지 않았습니다');
  act(() => observer.callback(entries, observer));
}

function renderWithSections() {
  return render(
    <>
      <SectionProgress />
      <main>
        {['opening', 'prologue', 'structure', 'closing'].map((id) => (
          <section key={id} id={id} tabIndex={-1} />
        ))}
      </main>
    </>,
  );
}

const nav = () => screen.getByRole('navigation', { name: '구역 진행' });
const current = () =>
  within(nav())
    .getAllByRole('link')
    .filter((link) => link.getAttribute('aria-current') === 'true');

describe('SectionProgress', () => {
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('구역 진행 nav 안에 처음·서사·구조·맺음 링크가 차례로 있고, 숨긴 기록 보관소는 없다(AC3·AC5)', () => {
    renderWithSections();
    const links = within(nav()).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['처음', '서사', '구조', '맺음']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['#opening', '#prologue', '#structure', '#closing']);
  });

  it('처음에는 처음 점 하나만 현재 구역이다(AC1·AC3)', () => {
    renderWithSections();
    expect(current()).toHaveLength(1);
    expect(current()[0]).toHaveAccessibleName('처음');
  });

  it('화면을 가장 많이 차지한 구역의 점 하나만 현재 구역이 된다(AC1)', () => {
    renderWithSections();
    showHeights({ opening: 200, prologue: 600 });
    expect(current()).toHaveLength(1);
    expect(current()[0]).toHaveAccessibleName('서사');

    // 서사가 화면을 빠져나가고 구조가 더 많이 보이면 구조로 바뀝니다(서사의 높이는 그대로 기억).
    showHeights({ prologue: 300, structure: 500 });
    expect(current()[0]).toHaveAccessibleName('구조');

    showHeights({ structure: 100, closing: 700 });
    expect(current()[0]).toHaveAccessibleName('맺음');
  });

  it('보이는 높이가 같으면 위쪽 구역을 고른다(AC1)', () => {
    renderWithSections();
    showHeights({ opening: 0, prologue: 400, structure: 400 });
    expect(current()[0]).toHaveAccessibleName('서사');
  });

  it('점을 누르면 그 구역으로 초점이 간다(AC2)', async () => {
    const user = userEvent.setup();
    renderWithSections();
    await user.click(within(nav()).getByRole('link', { name: '구조' }));
    expect(document.getElementById('structure')).toHaveFocus();
  });

  it('키보드 Enter로도 그 구역으로 초점이 간다(AC2)', async () => {
    const user = userEvent.setup();
    renderWithSections();
    within(nav()).getByRole('link', { name: '맺음' }).focus();
    await user.keyboard('{Enter}');
    expect(document.getElementById('closing')).toHaveFocus();
  });
});

describe('SectionProgress 기록 보관소 공개', () => {
  afterEach(() => {
    vi.doUnmock('@/shared/config');
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it('SHOW_ARCHIVE를 켜면 구조와 맺음 사이에 기록 점이 더해진다(AC5)', async () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    vi.resetModules();
    vi.doMock('@/shared/config', () => ({ SHOW_ARCHIVE: true }));
    const { SectionProgress: WithArchive } = await import('./SectionProgress');
    render(<WithArchive />);
    const links = within(nav()).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['처음', '서사', '구조', '기록', '맺음']);
  });
});
