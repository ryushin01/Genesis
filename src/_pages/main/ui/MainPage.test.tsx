// 메인 화면의 컴포넌트 테스트. 제목의 순서, 낭독기가 읽는 문장, 본문 바로가기처럼 "사용자와 보조기기가 받는 것"을 확인합니다.
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SHOW_ARCHIVE } from '@/shared/config';
import { MainPage } from './MainPage';

describe('MainPage', () => {
  it('작품 제목과 구역 제목을 순서대로 보여 준다', () => {
    render(<MainPage />);
    expect(screen.getByRole('heading', { level: 1, name: /프로젝트 제로/ })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      '서사',
      '세 개의 흐름',
      ...(SHOW_ARCHIVE ? ['기록 보관소'] : []),
    ]);
  });

  it('서사 문장은 단어로 나눠도 한 문장으로 읽힌다', () => {
    render(<MainPage />);
    const statement = document.querySelector('#prologue p');
    if (!statement) throw new Error('서사 문장이 없습니다');
    // 기호는 보조기기에서 숨기므로, 숨기지 않은 글자만 이으면 원래 문장이 된다
    const visible = [...statement.childNodes]
      .filter((node) => !(node instanceof Element && node.getAttribute('aria-hidden') === 'true'))
      .map((node) => node.textContent)
      .join('');
    expect(visible.replace(/\s+/g, ' ').trim()).toBe('다양한 신화관이 얽히고 우주적 규모로 확대되어 전쟁까지 이어지는 대서사시.');
  });

  it('기록 보관소는 켰을 때만 보이고, 아직 없는 자료는 준비 중으로 표시한다', () => {
    render(<MainPage />);
    // 콘텐츠가 완성될 때까지 숨깁니다(shared/config의 SHOW_ARCHIVE).
    expect(screen.queryAllByText('기록 준비 중')).toHaveLength(SHOW_ARCHIVE ? 4 : 0);
  });

  it('제목 아래 눈금 줄은 3 − MYTH, 2 − COSMOS, 1 − WAR, 0 순서로 보인다', () => {
    render(<MainPage />);
    // 눈금 줄은 꾸밈이라 aria-hidden이므로 역할로 찾지 않고, 보이는 글자를 그대로 맞춥니다(#95). 빼기 기호는 U+2212입니다.
    const axis = screen.getByRole('heading', { level: 1 }).nextElementSibling;
    if (!axis || axis.getAttribute('aria-hidden') !== 'true') throw new Error('눈금 줄이 없습니다');
    expect([...axis.children].map((tick) => tick.textContent)).toEqual(['3 − MYTH', '2 − COSMOS', '1 − WAR', '0']);
  });

  it('본문 바로가기를 제공한다', () => {
    render(<MainPage />);
    expect(screen.getByRole('link', { name: '본문 바로가기' })).toHaveAttribute('href', '#content');
    expect(document.getElementById('content')).toBeInTheDocument();
  });

  it('맺음 링크는 영문 "Return to Intro"로 인트로(/)로 돌아간다(#105)', () => {
    render(<MainPage />);
    const link = screen.getByRole('link', { name: 'Return to Intro' });
    expect(link).toHaveAttribute('href', '/');
    // 영문이라 낭독기가 영어 발음으로 읽도록 lang="en"을 둡니다.
    expect(link).toHaveAttribute('lang', 'en');
    expect(screen.queryByRole('link', { name: '인트로 다시 보기' })).not.toBeInTheDocument();
  });

  it('맺음 구역에 "링크 공유" 단추와 빈 상태 칸이 있다(#110 AC1)', () => {
    render(<MainPage />);
    const closing = document.getElementById('closing');
    if (!closing) throw new Error('맺음 구역이 없습니다');
    expect(within(closing).getByRole('button', { name: '링크 공유' })).toHaveAttribute('type', 'button');
    expect(within(closing).getByRole('status')).toBeEmptyDOMElement();
  });

  it('구역 진행 점은 본문보다 앞에 있고, 점마다 가리키는 구역이 화면에 있다(#107)', () => {
    render(<MainPage />);
    const progress = screen.getByRole('navigation', { name: '구역 진행' });
    // 초점 순서: 바로가기 → 메뉴 → (맨 위로) → 구역 진행 → 본문.
    expect(progress.compareDocumentPosition(screen.getByRole('main')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const links = within(progress).getAllByRole('link');
    expect(links).toHaveLength(SHOW_ARCHIVE ? 5 : 4);
    for (const link of links) {
      const section = document.getElementById(link.getAttribute('href')?.slice(1) ?? '');
      // 점으로 옮겨 온 구역이 초점을 받을 수 있어야 다음 Tab이 그 구역부터 이어집니다.
      expect(section?.tagName).toBe('SECTION');
      expect(section).toHaveAttribute('tabindex', '-1');
    }
  });

  it('바닥글에는 저작권 표시만 두고 출처·Storybook 링크는 두지 않는다', () => {
    render(<MainPage />);
    const footer = screen.getByRole('contentinfo');
    // 출처는 README 출처 표에만 모으고(1.8.2와 같은 방식), Storybook은 README의 링크로 들어갑니다(#87).
    expect(footer).toHaveTextContent('© 2026 project zero');
    expect(within(footer).queryAllByRole('link')).toHaveLength(0);
  });

  it('바닥글 저작권 표시는 정확히 "© 2026 project zero"이다', () => {
    render(<MainPage />);
    // toHaveTextContent는 일부만 맞아도 통과하므로, 앞뒤에 다른 글자(예: 예전 한글 이름)가 남지 않았는지 처음부터 끝까지 맞춰 봅니다(#91).
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/^© 2026 project zero$/);
  });
});
