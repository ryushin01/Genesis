// 모든 단위·컴포넌트 테스트 파일보다 먼저 실행되는 준비 파일(vitest.config.ts의 setupFiles).
// jest-dom: expect(요소).toBeInTheDocument(), toHaveAttribute() 같은 DOM 전용 확인 함수를 더해 줍니다.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// 테스트 하나가 끝날 때마다 화면에 그린 것을 지웁니다. 지우지 않으면 앞 테스트의 요소가 남아 다음 테스트의 getByRole에 함께 잡힙니다.
afterEach(cleanup);
