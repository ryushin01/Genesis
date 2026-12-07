// Steiger 설정: 폴더 구조가 Feature-Sliced Design 규칙을 지키는지 검사합니다(pnpm lint:fsd).
// 예: 아래층(shared)이 위층(_pages)을 가져오면 안 되고, 다른 조각의 안쪽 파일을 창구(index) 없이 가져오면 안 됩니다.
// - src/app은 Next의 라우트 폴더라 검사에서 뺍니다(다시 내보내기만 있음).
// - 층 이름을 _app·_pages로 바꿔 쓰므로(Next의 app과 겹치지 않게) "층 이름 오타" 규칙은 끕니다.
import { defineConfig } from 'steiger';
import fsd from '@feature-sliced/steiger-plugin';

export default defineConfig([...fsd.configs.recommended, { ignores: ['**/src/app/**'] }, { rules: { 'fsd/typo-in-layer-name': 'off' } }]);
