// 오류 화면의 스토리. 실제로 오류를 내지 않고도 화면을 볼 수 있습니다(오프라인 E2E도 이 스토리로 오류 화면을 확인).
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { ErrorPage } from './ErrorPage';

// 전역 오류 화면(GlobalError)은 <html>부터 그려 스토리 안에 넣을 수 없어 이 화면만 둡니다.
const meta: Meta<typeof ErrorPage> = {
  title: 'app/ErrorPage',
  component: ErrorPage,
  args: { error: new Error('스토리 예시 오류'), retry: fn() },
};

export default meta;
export const Default: StoryObj<typeof ErrorPage> = {};
