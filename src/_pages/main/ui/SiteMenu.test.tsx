// 메뉴의 컴포넌트 테스트. userEvent는 실제 사용자처럼 클릭합니다(누르기 → 떼기 → 클릭 → 초점 이동).
// 테스트 환경(jsdom)에는 <dialog>의 showModal·close가 없어, 테스트 앞에서 열림 상태만 바꾸는 간단한 대역을 넣습니다.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SiteMenu } from './SiteMenu';

describe('SiteMenu', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.open = false;
    });
  });

  // 대표 지정(#89): 화면 글자는 '• Menu •'(점은 꾸밈), 낭독기가 읽는 이름은 'Menu'만입니다.
  it('메뉴 버튼은 앞뒤에 점을 두고, 이름은 Menu로만 읽힌다', () => {
    render(<SiteMenu />);
    const trigger = screen.getByRole('button', { name: 'Menu' });
    // 점과 글자 사이 간격은 CSS(gap)로 주므로 글자 사이 공백은 따지지 않습니다.
    expect(trigger).toHaveTextContent(/^•\s*Menu\s*•$/);
  });

  it('메뉴를 열고 닫는다', async () => {
    const user = userEvent.setup();
    render(<SiteMenu />);
    await user.click(screen.getByRole('button', { name: /menu/i }));
    const dialog = screen.getByRole('dialog', { name: '사이트 메뉴' });
    expect(dialog).toHaveAttribute('open');
    await user.click(screen.getByRole('button', { name: '닫기' }));
    expect(dialog).not.toHaveAttribute('open');
  });

  it('구역 링크를 누르면 메뉴를 닫고 그 구역으로 초점을 옮긴다', async () => {
    const user = userEvent.setup();
    render(
      <>
        <SiteMenu />
        <section id="structure" tabIndex={-1} aria-label="세 개의 흐름" />
      </>,
    );
    await user.click(screen.getByRole('button', { name: /menu/i }));
    const dialog = screen.getByRole('dialog', { name: '사이트 메뉴' });
    await user.click(screen.getByRole('link', { name: /구조/ }));
    expect(dialog).not.toHaveAttribute('open');
    expect(screen.getByRole('region', { name: '세 개의 흐름' })).toHaveFocus();
  });
});
