// 맺음 구역 '링크 공유' 단추의 컴포넌트 테스트(#110).
// jsdom에는 기기 공유(navigator.share)가 없고, user-event는 setup() 때 자기 클립보드 대역을 navigator에 넣습니다.
// 그래서 setup() 뒤에 share·clipboard를 시험마다 원하는 대역으로 다시 정의합니다.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ShareLink } from './ShareLink';

const URL = 'https://zero.ryushin0.co.kr/main';

/** navigator의 속성을 대역으로 바꿉니다. undefined면 그 기능이 없는 브라우저처럼 지웁니다. */
function setNavigator(key: 'share' | 'clipboard', value: unknown) {
  Object.defineProperty(navigator, key, { configurable: true, writable: true, value });
}

/** 단추를 그리고 user-event를 준비한 뒤 share·clipboard 대역을 넣습니다. */
function setup({ share, writeText }: { share?: (data: ShareData) => Promise<void>; writeText?: (text: string) => Promise<void> }) {
  const user = userEvent.setup();
  render(<ShareLink />);
  setNavigator('share', share);
  setNavigator('clipboard', writeText ? { writeText } : undefined);
  return { user, button: screen.getByRole('button', { name: '링크 공유' }) };
}

describe('ShareLink', () => {
  afterEach(() => {
    setNavigator('share', undefined);
    setNavigator('clipboard', undefined);
  });

  it('처음에는 단추와 빈 상태 칸만 보인다(AC1)', () => {
    setup({});
    expect(screen.getByRole('button', { name: '링크 공유' })).toHaveAttribute('type', 'button');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('기기 공유가 있으면 제목과 대표 주소로 공유 창을 연다(AC2)', async () => {
    const share = vi.fn(() => Promise.resolve());
    const writeText = vi.fn(() => Promise.resolve());
    const { user, button } = setup({ share, writeText });
    await user.click(button);
    expect(share).toHaveBeenCalledWith({ title: '프로젝트 제로', url: URL });
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('기기 공유를 취소하면 복사하지 않고 아무 안내도 하지 않는다', async () => {
    const share = vi.fn(() => Promise.reject(new DOMException('취소', 'AbortError')));
    const writeText = vi.fn(() => Promise.resolve());
    const { user, button } = setup({ share, writeText });
    await user.click(button);
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('기기 공유가 취소가 아닌 오류로 실패하면 복사로 넘어간다', async () => {
    const share = vi.fn(() => Promise.reject(new DOMException('막힘', 'NotAllowedError')));
    const writeText = vi.fn(() => Promise.resolve());
    const { user, button } = setup({ share, writeText });
    await user.click(button);
    expect(writeText).toHaveBeenCalledWith(URL);
    expect(screen.getByRole('status')).toHaveTextContent('링크를 복사했어요');
  });

  it('기기 공유가 없으면 주소를 복사하고 상태 칸으로 알린다(AC3)', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const { user, button } = setup({ writeText });
    await user.click(button);
    expect(writeText).toHaveBeenCalledWith(URL);
    expect(screen.getByRole('status')).toHaveTextContent('링크를 복사했어요');
  });

  it('키보드(Enter)로도 누를 수 있다(AC1)', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const { user, button } = setup({ writeText });
    button.focus();
    await user.keyboard('{Enter}');
    expect(writeText).toHaveBeenCalledWith(URL);
    expect(button).toHaveFocus();
  });

  it('복사도 실패하면 주소를 선택할 수 있는 칸으로 보여 준다(AC4)', async () => {
    const writeText = vi.fn(() => Promise.reject(new Error('권한 없음')));
    const { user, button } = setup({ writeText });
    await user.click(button);
    expect(screen.getByRole('status')).toHaveTextContent('복사하지 못했어요. 아래 주소를 직접 복사해 주세요.');
    const field = screen.getByRole('textbox', { name: '공유할 주소' });
    expect(field).toHaveValue(URL);
    expect(field).toHaveAttribute('readonly');
  });

  it('클립보드 기능이 아예 없어도 주소 칸을 보여 준다(AC4)', async () => {
    const { user, button } = setup({});
    await user.click(button);
    expect(screen.getByRole('textbox', { name: '공유할 주소' })).toHaveValue(URL);
  });

  it('처리 중에는 단추를 잠그고 "처리 중…"을 보이며, 다시 눌러도 한 번만 처리한다', async () => {
    let finish = () => {};
    const share = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const { user, button } = setup({ share });
    await user.click(button);
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('처리 중…');
    await user.click(button);
    expect(share).toHaveBeenCalledTimes(1);
    finish();
    await vi.waitFor(() => expect(button).not.toHaveAttribute('aria-disabled'));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
