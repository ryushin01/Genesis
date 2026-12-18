// '링크 공유' 단추의 스토리(#110). 기본 모습(단추와 빈 상태 칸)을 보여 주고, 접근성 애드온·스토리 axe 검사에 포함됩니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ShareLink } from './ShareLink';

const meta: Meta<typeof ShareLink> = {
  title: 'pages/main/ShareLink',
  component: ShareLink,
};

export default meta;
export const Default: StoryObj<typeof ShareLink> = {};
