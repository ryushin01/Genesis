// Storybook 스토리: 컴포넌트를 앱 밖에서 따로 띄워 보는 문서. 배포본의 /storybook/에서 볼 수 있고, E2E가 모든 스토리를 axe로 접근성 검사합니다.
// Meta는 스토리 묶음의 설정(목록에 보일 제목, 대상 컴포넌트, 기본 속성), StoryObj는 스토리 하나입니다. 빈 객체 {}는 기본 속성 그대로 그린다는 뜻입니다.
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { IntroExperience } from './IntroExperience';

const meta: Meta<typeof IntroExperience> = {
  title: 'pages/intro/IntroExperience',
  component: IntroExperience,
};

export default meta;
export const Default: StoryObj<typeof IntroExperience> = {};
