// 글꼴 조각 늦게 붙이기(RestFonts)의 테스트.
// vi.useFakeTimers(): 시간을 가짜로 바꿔, 1초를 실제로 기다리지 않고 vi.advanceTimersByTime으로 넘깁니다.
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RestFonts } from './RestFonts';

const fontLink = () => document.head.querySelector<HTMLLinkElement>('link[href="/fonts/test.css"]');

describe('RestFonts', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('페이지를 다 받고 1초 뒤에 나머지 글꼴 CSS를 낮은 우선순위로 붙이고, 받으면 적용한다', () => {
    const { unmount } = render(<RestFonts href="/fonts/test.css" />);
    expect(fontLink()).toBeNull();

    vi.advanceTimersByTime(1000);
    const link = fontLink();
    expect(link?.rel).toBe('stylesheet');
    expect(link?.media).toBe('print');

    link?.dispatchEvent(new Event('load'));
    expect(link?.media).toBe('all');

    unmount();
    expect(fontLink()).toBeNull();
  });
});
