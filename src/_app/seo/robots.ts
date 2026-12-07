// robots.txt: 검색 엔진 로봇에게 "어디를 읽어도 되는지" 알려 주는 파일. Next가 이 함수의 결과로 /robots.txt를 만듭니다.
import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/shared/config';

/** 모든 화면을 읽게 하되, 함께 배포한 디자인 시스템(Storybook)은 검색 결과에 올리지 않습니다. sitemap의 위치도 알려 줍니다. */
export function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: '/storybook/' }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
