// 구역 진행 점의 스토리(#107). 구역이 없는 화면이라 '처음' 점이 현재 구역인 기본 모습만 보여 줍니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { SectionProgress } from './SectionProgress';

const meta: Meta<typeof SectionProgress> = {
  title: 'pages/main/SectionProgress',
  component: SectionProgress,
};

export default meta;
export const Default: StoryObj<typeof SectionProgress> = {};
