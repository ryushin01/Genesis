// '맨 위로' 버튼의 컴포넌트 테스트(#101).
// jsdom은 실제로 스크롤하지 않으므로 window.scrollY를 바꾼 뒤 scroll 이벤트를 보내 "내려간 상태"를 흉내 냅니다.
// scrollTo·matchMedia도 jsdom에 없거나 동작하지 않아 대역(vi.fn)을 넣습니다.
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BackToTop } from './BackToTop';

/** 문서를 y만큼 내린 것처럼 만들고 scroll 이벤트를 보냅니다. */
function scrollToY(y: number) {
  act(() => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: y });
    window.dispatchEvent(new Event('scroll'));
  });
}

/** 동작 줄이기 설정을 흉내 냅니다. */
function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: reduce && query === '(prefers-reduced-motion: reduce)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

function renderWithMain() {
  return render(
    <>
      <main id="content" tabIndex={-1} />
      <BackToTop />
    </>,
  );
}

describe('BackToTop', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
    window.scrollTo = vi.fn();
    mockReducedMotion(false);
    scrollToY(0);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('맨 위에서는 버튼이 없다', () => {
    renderWithMain();
    expect(screen.queryByRole('button', { name: /맨 위로/ })).not.toBeInTheDocument();
  });

  it('첫 화면 높이만큼 내려가면 버튼이 나타나고, 다시 올라오면 사라진다', () => {
    renderWithMain();
    scrollToY(800);
    expect(screen.getByRole('button', { name: /맨 위로/ })).toBeInTheDocument();
    scrollToY(100);
    expect(screen.queryByRole('button', { name: /맨 위로/ })).not.toBeInTheDocument();
  });

  it('누르면 부드러운 스크롤 없이 바로 맨 위로 가고 본문 시작으로 초점을 옮긴다(#105)', async () => {
    const user = userEvent.setup();
    renderWithMain();
    scrollToY(2000);
    await user.click(screen.getByRole('button', { name: /맨 위로/ }));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('동작 줄이기에서도 바로 이동한다', async () => {
    mockReducedMotion(true);
    const user = userEvent.setup();
    renderWithMain();
    scrollToY(2000);
    await user.click(screen.getByRole('button', { name: /맨 위로/ }));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
  });

  it('버튼에 초점이 있는 채로 첫 화면까지 올라가 버튼이 사라지면 초점이 본문 시작으로 간다(#103)', () => {
    renderWithMain();
    scrollToY(2000);
    screen.getByRole('button', { name: /맨 위로/ }).focus();
    // PageUp·Home 키로 올라간 것처럼 버튼 클릭 없이 스크롤만 바꿉니다.
    scrollToY(0);
    expect(screen.queryByRole('button', { name: /맨 위로/ })).not.toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('버튼에 초점이 없을 때 올라가 버튼이 사라지면 초점을 옮기지 않는다(#103)', () => {
    renderWithMain();
    scrollToY(2000);
    scrollToY(0);
    expect(screen.getByRole('main')).not.toHaveFocus();
    expect(document.body).toHaveFocus();
  });

  it('키보드(Enter·Space)로도 누를 수 있다', async () => {
    const user = userEvent.setup();
    renderWithMain();
    scrollToY(2000);
    const button = screen.getByRole('button', { name: /맨 위로/ });
    button.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('main')).toHaveFocus();
    button.focus();
    await user.keyboard(' ');
    expect(window.scrollTo).toHaveBeenCalledTimes(2);
  });
});
