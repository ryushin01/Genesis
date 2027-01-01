// 인트로 컴포넌트의 테스트.
// 3D 장면(createPhoenixScene)은 가짜로 바꿉니다(vi.mock). 테스트 환경에는 WebGL이 없고, 여기서 보려는 것은 장면이 아니라
// "컴포넌트가 장면을 언제 만들고, 멈추고, 치우는가"와 화면에 무엇이 보이는가입니다.
// 동작 줄이기 설정은 window.matchMedia를 가짜로 바꿔 흉내 냅니다(vi.stubGlobal).
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IntroExperience } from './IntroExperience';

const setPaused = vi.fn();
const stop = vi.fn();

vi.mock('../lib/createPhoenixScene', () => ({
  createPhoenixScene: () => ({ setProgress: vi.fn(), setPointer: vi.fn(), setPaused, stop, dispose: vi.fn() }),
}));

function stubReducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', () => ({
    matches: reduce,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

/** 페이지를 연 채로 운영체제의 동작 줄이기를 바꾸는 상황. 돌려받은 함수로 설정을 바꿉니다. */
function stubChangingReducedMotion(initial: boolean) {
  let matches = initial;
  const listeners = new Set<() => void>();
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return matches;
    },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));
  return (reduce: boolean) => {
    matches = reduce;
    listeners.forEach((listener) => listener());
  };
}

describe('IntroExperience', () => {
  beforeEach(() => {
    setPaused.mockClear();
    stop.mockClear();
    window.scrollTo = vi.fn();
  });

  it('동작 줄이기에서는 정지 장면과 결말 이미지를 꾸밈으로 보이고, 장면을 띄우면 보이지 않는다', () => {
    stubReducedMotion(true);
    const { container, unmount } = render(<IntroExperience />);
    const stills = container.querySelectorAll('[data-still]');
    expect([...stills].map((still) => still.getAttribute('data-still'))).toEqual(['flight', 'finale']);
    stills.forEach((still) => expect(still).toHaveAttribute('aria-hidden', 'true'));
    unmount();

    stubReducedMotion(false);
    const motion = render(<IntroExperience />);
    expect(motion.container.querySelectorAll('[data-still]')).toHaveLength(0);
  });

  it('머리글 로고는 화면 크기(40px)와 같은 그림을 1배 화면에 써서 줄여 그리지 않는다', () => {
    stubReducedMotion(true);
    render(<IntroExperience />);
    const logo = screen.getByRole('img', { name: 'project zero' });
    expect(logo).toHaveAttribute('width', '40');
    expect(logo.getAttribute('srcset')).toContain('/brand/logo-40.webp 1x');
  });

  it('메인으로 가는 링크는 이야기 마지막에 하나만 있다', () => {
    stubReducedMotion(true);
    render(<IntroExperience />);
    const link = screen.getByRole('link', { name: '메인으로 들어가기' });
    expect(link).toHaveAttribute('href', '/main');
    const toMain = screen.getAllByRole('link').filter((a) => a.getAttribute('href') === '/main');
    expect(toMain).toHaveLength(1);
    // 3D 모델·아이콘 출처는 README에만 모으므로(#83) 인트로 끝에는 출처 링크를 두지 않습니다.
    expect(screen.queryByRole('link', { name: /출처/ })).toBeNull();
    const headings = screen.getAllByRole('heading');
    expect(headings.at(-1)?.compareDocumentPosition(link)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('동작 줄이기를 쓰면 장면을 띄우지 않는다', () => {
    stubReducedMotion(true);
    const { container } = render(<IntroExperience />);
    expect(container.querySelector('canvas')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('배경 애니메이션을 정지하고 다시 재생할 수 있다', async () => {
    stubReducedMotion(false);
    const user = userEvent.setup();
    render(<IntroExperience />);
    const pause = await screen.findByRole('button', { name: '배경 애니메이션 정지' });
    await user.click(pause);
    expect(setPaused).toHaveBeenLastCalledWith(true);
    await user.click(screen.getByRole('button', { name: '배경 애니메이션 재생' }));
    await waitFor(() => expect(setPaused).toHaveBeenLastCalledWith(false));
  });

  it('장면을 불러오는 동안 처음부터 있던 상태 영역이 알리고, 다 불러오면 비운다', async () => {
    stubReducedMotion(false);
    render(<IntroExperience />);
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('불사조를 깨우는 중');
    await screen.findByRole('button', { name: '배경 애니메이션 정지' });
    expect(screen.getByRole('status')).toBe(status);
    expect(status).toBeEmptyDOMElement();
  });

  it('정지 버튼은 이야기의 링크보다 먼저 키보드 초점을 받고, 정지하면 화면의 애니메이션도 멈춘다', async () => {
    stubReducedMotion(false);
    const user = userEvent.setup();
    const { container } = render(<IntroExperience />);
    const pause = await screen.findByRole('button', { name: '배경 애니메이션 정지' });
    const enter = screen.getByRole('link', { name: '메인으로 들어가기' });
    expect(pause.compareDocumentPosition(enter) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await user.click(pause);
    expect(container.firstElementChild).toHaveAttribute('data-paused', 'true');
  });

  it('동작 줄이기를 켰다 끄면 로딩 화면부터 다시 보이고, 정지 상태를 새 장면에 넘긴다', async () => {
    const setReducedMotion = stubChangingReducedMotion(false);
    const user = userEvent.setup();
    const { container } = render(<IntroExperience />);
    await user.click(await screen.findByRole('button', { name: '배경 애니메이션 정지' }));

    act(() => setReducedMotion(true));
    expect(container.querySelector('canvas')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();

    // 정지 버튼을 누를 때의 호출과 섞이지 않게, 새 장면이 받는 호출만 봅니다.
    setPaused.mockClear();
    act(() => setReducedMotion(false));
    expect(container.firstElementChild).toHaveAttribute('data-scene', 'loading');
    expect(screen.getByRole('status')).toHaveTextContent('불사조를 깨우는 중');
    expect(screen.queryByRole('button', { name: /배경 애니메이션/ })).toBeNull();

    await screen.findByRole('button', { name: '배경 애니메이션 재생' });
    expect(setPaused).toHaveBeenCalledTimes(1);
    expect(setPaused).toHaveBeenCalledWith(true);
  });

  it('마우스를 따라오는 원은 마우스가 창 밖으로 나가면 숨는다', () => {
    stubReducedMotion(false);
    const { container } = render(<IntroExperience />);
    const shown = () => container.querySelector('[data-visible="true"]');
    expect(shown()).toBeNull();

    fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 120, clientY: 80 });
    expect(shown()).toHaveStyle({ translate: '120px 80px' });

    // 창 가장자리에 원이 남아 있지 않아야 합니다.
    fireEvent.pointerLeave(document.documentElement);
    expect(shown()).toBeNull();
  });

  it('장 바로가기: 칩 버튼과 여섯 장의 목록이 있고, 장을 고르면 그 장의 글이 보이는 자리로 옮긴다', async () => {
    stubReducedMotion(false);
    const user = userEvent.setup();
    render(<IntroExperience />);
    // 칩은 지금 지나는 장의 이름을 보여 주는 버튼이고, 목록을 엽니다.
    expect(screen.getByRole('button', { name: /장 바로가기/ })).toHaveTextContent('Prologue');
    // 목록은 열기 전에는 숨어 있으므로(popover) 숨은 요소까지 찾습니다. 숨은 요소는 이름이 계산되지 않아 속성으로 확인합니다.
    const nav = screen.getByRole('navigation', { hidden: true });
    expect(nav).toHaveAttribute('aria-label', '장 바로가기');
    const names = Array.from(nav.querySelectorAll('a')).map((link) => link.textContent);
    expect(names).toEqual(['Prologue', 'myths', 'entangled', 'cosmos', 'war', 'zero']);

    // 시험 환경에는 레이아웃이 없어 위치는 0으로 계산됩니다. 스크롤을 직접 옮기는지만 봅니다.
    await user.click(screen.getByRole('link', { name: 'war', hidden: true }));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: expect.any(Number) });
  });

  it('장을 고르면 주소에 그 장을 남겨, 그 주소로 같은 장을 다시 열 수 있다', async () => {
    stubReducedMotion(false);
    const user = userEvent.setup();
    const { unmount } = render(<IntroExperience />);
    await user.click(screen.getByRole('link', { name: 'war', hidden: true }));
    // 기록을 쌓지 않고(뒤로 가기가 장마다 멈추지 않게) 주소만 바꿉니다.
    expect(window.location.hash).toBe('#chapter-war');
    unmount();

    // 장 주소로 열면 그 장의 글이 보이는 자리로 한 번 옮기고, 목록에서 지금 장을 알립니다.
    vi.mocked(window.scrollTo).mockClear();
    render(<IntroExperience />);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: expect.any(Number) });
    window.history.replaceState(null, '', window.location.pathname);
  });

  it('주소에 장이 없거나 모르는 장이면 스크롤을 옮기지 않는다', () => {
    stubReducedMotion(false);
    window.history.replaceState(null, '', '#chapter-nowhere');
    render(<IntroExperience />);
    expect(window.scrollTo).not.toHaveBeenCalled();
    window.history.replaceState(null, '', window.location.pathname);
  });

  it('장 목록에서 지금 지나는 장을 aria-current로 알린다', () => {
    stubReducedMotion(false);
    render(<IntroExperience />);
    const current = Array.from(screen.getByRole('navigation', { hidden: true }).querySelectorAll('a[aria-current]'));
    expect(current.map((link) => link.textContent)).toEqual(['Prologue']);
  });

  it('동작 줄이기에서는 장이 짧아 장 바로가기를 두지 않는다', () => {
    stubReducedMotion(true);
    render(<IntroExperience />);
    expect(screen.queryByRole('navigation', { hidden: true })).toBeNull();
  });

  it('메인 링크에 키보드 초점이 오면 맨 아래로 이동한다', async () => {
    stubReducedMotion(true);
    render(<IntroExperience />);
    screen.getByRole('link', { name: '메인으로 들어가기' }).focus();
    expect(window.scrollTo).toHaveBeenCalled();
  });

  it('메인으로 들어가는 링크를 누르면 화면이 바뀌기 전에 장면 그리기부터 멈춘다', async () => {
    // GPU 없이 그리는 느린 기기에서는 장면이 메인 스레드를 차지해, 그리기를 멈추지 않으면 화면 전환이 몇 초씩 늦어집니다.
    stubReducedMotion(false);
    render(<IntroExperience />);
    await screen.findByRole('button', { name: '배경 애니메이션 정지' });
    const enter = screen.getByRole('link', { name: '메인으로 들어가기' });
    // 이동은 막고(시험 환경에는 라우터가 없음) 누른 순간의 동작만 봅니다.
    enter.addEventListener('click', (event) => event.preventDefault());

    // 새 탭으로 여는 클릭은 이 화면에 남으므로 멈추지 않습니다.
    fireEvent.click(enter, { ctrlKey: true });
    expect(stop).not.toHaveBeenCalled();
    fireEvent.click(enter);
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('로딩 중에는 뒤의 본문이 inert이고 진행률을 알리며, 다 불러오면 서서히 사라진 뒤 치워진다', async () => {
    stubReducedMotion(false);
    const { container } = render(<IntroExperience />);
    const bar = screen.getByRole('progressbar', { name: '불사조를 깨우는 중' });
    expect(bar).toHaveAttribute('aria-valuenow');
    const main = screen.getByRole('main');
    expect(main).toHaveAttribute('inert');
    // 장면이 준비돼도 로딩 화면이 다 사라질 때까지는 덮고 있습니다.
    await waitFor(() => expect(container.querySelector('[data-loader="exit"]')).not.toBeNull(), { timeout: 4000 });
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull(), { timeout: 5000 });
    expect(main).not.toHaveAttribute('inert');
  }, 10_000);

  it('3부터 1까지 센 뒤에야 넘어가고, 바로 다 불러와도 그 전에는 넘어가지 않는다', async () => {
    stubReducedMotion(false);
    const { container } = render(<IntroExperience />);
    const bar = screen.getByRole('progressbar', { name: '불사조를 깨우는 중' });
    expect(bar).toHaveTextContent(/깨우는 중3$/);
    await waitFor(() => expect(bar).toHaveTextContent(/깨우는 중2$/), { timeout: 1500 });
    await waitFor(() => expect(bar).toHaveTextContent(/깨우는 중1$/), { timeout: 1500 });
    expect(container.querySelector('[data-loader="on"]')).not.toBeNull();
    await waitFor(() => expect(container.querySelector('[data-loader="exit"]')).not.toBeNull(), { timeout: 1500 });
    await waitFor(() => expect(container.querySelector('[data-loader]')).toBeNull(), { timeout: 1500 });
  }, 10_000);

  it('연출 건너뛰기를 누르면 장면이 준비되기 전에도 로딩 화면만 걷고, 장면은 준비되는 대로 나타난다', async () => {
    stubReducedMotion(false);
    const user = userEvent.setup();
    const { container } = render(<IntroExperience />);
    expect(container.firstElementChild).toHaveAttribute('data-scene', 'loading');
    await user.click(screen.getByRole('button', { name: '연출 건너뛰기' }));
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByRole('main')).not.toHaveAttribute('inert');
    await screen.findByRole('button', { name: '배경 애니메이션 정지' });
    expect(container.firstElementChild).toHaveAttribute('data-scene', 'ready');
  });

  it('Escape를 누르면 로딩 화면을 바로 치우고 글을 읽을 수 있다', async () => {
    stubReducedMotion(false);
    const user = userEvent.setup();
    render(<IntroExperience />);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByRole('main')).not.toHaveAttribute('inert');
  });

  it('서버가 보내는 첫 화면부터 로딩 화면이 덮고, 스크립트가 없어도 본문은 막지 않는다', () => {
    const page = document.createElement('div');
    page.innerHTML = renderToString(<IntroExperience />);
    expect(page.querySelector('[role="progressbar"]')).toHaveAccessibleName('불사조를 깨우는 중');
    expect(page.querySelector('main')).not.toHaveAttribute('inert');
  });

  it('동작 줄이기에서는 로딩 화면이 없고 본문이 inert가 아니다', () => {
    stubReducedMotion(true);
    render(<IntroExperience />);
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByRole('main')).not.toHaveAttribute('inert');
  });
});
