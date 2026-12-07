// 오류 화면의 컴포넌트 테스트(Testing Library).
// 원칙: 구현이 아니라 "사용자가 보는 것"을 확인합니다. 요소는 역할과 이름으로 찾습니다(getByRole("button", { name: "다시 시도" })).
// 이렇게 찾을 수 있다는 것 자체가 화면 낭독기 사용자도 그 요소를 찾을 수 있다는 뜻입니다.
// vi.mock: 진짜 모니터링 모듈 대신 가짜를 끼워, 오류가 보고됐는지만 확인합니다. vi.hoisted는 그 가짜를 import보다 먼저 만들어 둡니다.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ErrorPage } from './ErrorPage';

const monitoring = vi.hoisted(() => ({ reportError: vi.fn() }));
vi.mock('../../monitoring', () => monitoring);

describe('ErrorPage', () => {
  it('오류를 보고하고, 다시 시도하거나 메인으로 갈 수 있다', async () => {
    const user = userEvent.setup();
    const error = new Error('그리기 실패');
    const retry = vi.fn();
    render(<ErrorPage error={error} retry={retry} />);

    expect(monitoring.reportError).toHaveBeenCalledWith(error);
    expect(screen.getByRole('heading', { level: 1, name: '화면을 그리지 못했습니다' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '메인으로 가기' })).toHaveAttribute('href', '/main');

    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
