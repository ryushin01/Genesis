// robots.txt·sitemap.xml 내용의 단위 테스트. 운영 주소가 바뀌면 이 테스트의 주소도 함께 고칩니다.
import { describe, expect, it } from 'vitest';
import { robots, sitemap } from './index';

describe('검색 엔진 파일', () => {
  it('robots.txt는 모든 화면을 열고 Storybook만 빼며 sitemap 위치를 알린다', () => {
    expect(robots()).toEqual({
      rules: [{ userAgent: '*', allow: '/', disallow: '/storybook/' }],
      sitemap: 'https://genesis-ryushin01.pages.dev/sitemap.xml',
    });
  });

  it('sitemap.xml에는 인트로와 메인의 절대 주소가 있다', () => {
    expect(sitemap().map(({ url }) => url)).toEqual(['https://genesis-ryushin01.pages.dev/', 'https://genesis-ryushin01.pages.dev/main']);
  });
});
