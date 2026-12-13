// 인트로 화면의 서버 컴포넌트.
// 'use client'가 없는 컴포넌트는 서버(이 저장소에서는 빌드할 때)에서 HTML로 만들어집니다. 여기서는 브라우저가 3D 모델을
// 일찍 받기 시작하도록 <link rel="preload">를 HTML에 넣고, 실제로 움직이는 부분은 클라이언트 컴포넌트(IntroExperience)에 맡깁니다.
import type { Metadata } from 'next';
import { preload } from 'react-dom';
import { SITE_NAME } from '@/shared/config';
import { readCustomModels } from '../api/readCustomModels';
import { MODEL_URLS } from '../model/assets';
import { IntroExperience } from './IntroExperience';

// metadata: Next가 <title>과 <link rel="canonical">을 만드는 데 쓰는 값. absolute는 레이아웃의 제목 틀("%s | 프로젝트 제로")을 쓰지 않고 이 제목만 씁니다.
export const metadata: Metadata = {
  title: { absolute: SITE_NAME },
  alternates: { canonical: '/' },
};

export function IntroPage() {
  // 불사조 모델(약 1.7MB)과 비행 타임라인을, 브라우저가 JS를 받고 실행하는 동안 "함께" 받기 시작합니다.
  // 이것이 없으면 JS 실행 → 장면 코드 받기 → 그제야 모델 받기 순서가 되어(워터폴) 장면이 늦게 뜹니다.
  // media: 동작 줄이기를 켠 사용자는 장면을 띄우지 않으므로 받지 않습니다.
  // as: 'fetch' + crossOrigin: 'anonymous': 나중에 fetch가 같은 조건으로 요청해야 미리 받은 것을 그대로 씁니다.
  const motion = '(prefers-reduced-motion: no-preference)';
  // public/models/custom에 넣은 교체 모델을 찾습니다(빌드할 때 한 번, 개발 서버에서는 새로 고칠 때마다). 목록을 손으로 고칠 필요가 없습니다.
  const customModels = readCustomModels();
  // 교체한 불사조가 있으면 그것을 미리 받습니다(장면도 그 주소를 먼저 읽음).
  preload(customModels.phoenix ?? MODEL_URLS.phoenix, { as: 'fetch', crossOrigin: 'anonymous', media: motion });
  preload(MODEL_URLS.flight, { as: 'fetch', crossOrigin: 'anonymous', media: motion });
  preload(MODEL_URLS.flightMobile, { as: 'fetch', crossOrigin: 'anonymous', media: motion });
  return <IntroExperience customModels={customModels} />;
}
