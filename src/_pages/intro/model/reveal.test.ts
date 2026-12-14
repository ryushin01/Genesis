// 글자 투명도 계산(chapterReveal, stickyProgress)의 단위 테스트.
// 경계 값(0, 1, 첫 장, 마지막 장)을 골라 확인합니다. 버그는 대개 경계에서 납니다.
import { describe, expect, it } from 'vitest';
import { chapterReveal, chapterScrollTop, stickyProgress } from './reveal';

describe('chapterReveal', () => {
  it('중간 구간에서는 완전히 보인다', () => {
    expect(chapterReveal(0.5)).toBe(1);
  });

  it('구간의 시작과 끝에서는 사라진다', () => {
    expect(chapterReveal(0)).toBe(0);
    expect(chapterReveal(1)).toBe(0);
  });

  it('첫 구간은 처음부터 보이고 마지막 구간은 끝까지 남는다', () => {
    expect(chapterReveal(0, { first: true })).toBe(1);
    expect(chapterReveal(1, { last: true })).toBe(1);
  });

  it('마지막 구간은 깃털이 내려앉아 로고가 될 때(끝 무렵)에야 나타난다', () => {
    expect(chapterReveal(0.5, { last: true })).toBe(0);
    expect(chapterReveal(0.95, { last: true })).toBe(1);
  });
});

describe('stickyProgress', () => {
  it('요소 위치를 0~1로 바꾼다', () => {
    expect(stickyProgress(0, 2000, 1000)).toBe(0);
    expect(stickyProgress(-500, 2000, 1000)).toBe(0.5);
    expect(stickyProgress(-3000, 2000, 1000)).toBe(1);
  });

  it('요소가 화면보다 작으면 끝난 것으로 본다', () => {
    expect(stickyProgress(0, 500, 1000)).toBe(1);
  });
});

describe('chapterScrollTop', () => {
  // 장의 위쪽 2000px, 길이 3000px, 화면 높이 1000px → 장 안에서 스크롤할 수 있는 거리는 2000px
  const place = (index: number) => chapterScrollTop(index, 6, 2000, 3000, 1000);

  it('표제 장은 맨 위, 결말 장은 맨 아래, 나머지는 글이 다 보이는 한가운데로 옮긴다', () => {
    expect(place(0)).toBe(2000);
    expect(place(5)).toBe(4000);
    expect(place(3)).toBe(3000);
  });

  it('장이 화면보다 짧으면(동작 줄이기) 장의 맨 위로 옮긴다', () => {
    expect(chapterScrollTop(3, 6, 500, 800, 1000)).toBe(500);
  });
});
