// sitemap.xml: 검색 엔진에 "이 사이트에는 이런 화면이 있다"고 알려 주는 목록. 화면을 더하면 여기에도 더합니다.
import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/shared/config';

/** 인트로와 메인. 내용이 작품 자료와 함께 가끔 바뀌므로 갱신 주기는 monthly, 첫 화면인 인트로의 우선순위를 가장 높게 둡니다. */
export function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'monthly', priority: 1 },
    { url: `${SITE_URL}/main`, changeFrequency: 'monthly', priority: 0.8 },
  ];
}
