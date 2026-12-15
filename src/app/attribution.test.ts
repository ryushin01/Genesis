// 3D 모델 출처 표기(CC BY 4.0)가 README '출처' 표와 라이선스 원문에 남아 있는지 확인하는 테스트.
// 화면의 출처 링크를 뺀 뒤(인트로 1.8.2, 메인 1.8.4) 표기는 이 두 곳에만 있으므로, 실수로 지우면 여기서 잡는다.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '../..');

// CC BY 4.0은 작품명·작가 표기가 조건이므로 모델마다 README 표의 행과 라이선스 원문 파일을 함께 본다.
const CC_BY_MODELS = [
  { title: '“Feathers” 3D 모델', author: 'victorberdugo1', license: 'public/models/feathers-license.txt' },
  { title: '“Phoenix Logo” 3D 모델', author: 'Suraj-456tyu', license: 'public/models/phoenix-logo-license.txt' },
];

describe('3D 모델 출처 표기', () => {
  // '## 출처' 제목부터 다음 '## ' 제목 전까지만 잘라, 다른 절에 같은 이름이 있어도 통과하지 않게 한다.
  const readme = readFileSync(path.join(root, 'README.md'), 'utf8');
  const sourcesSection = readme.split(/^## /m).find((section) => section.startsWith('출처')) ?? '';

  it('README에 출처 절이 있다', () => {
    expect(sourcesSection, 'README.md의 "## 출처" 절을 지우지 마세요(AGENTS.md 8절)').not.toBe('');
  });

  it.each(CC_BY_MODELS)('README 출처 표에 $title 행이 있다(작가·CC BY 4.0 포함)', ({ title, author }) => {
    const row = sourcesSection.split('\n').find((line) => line.startsWith('|') && line.includes(title));
    expect(row, `README 출처 표에서 ${title} 행을 지우지 마세요`).toBeDefined();
    expect(row).toContain(author);
    expect(row).toContain('CC BY 4.0');
  });

  it.each(CC_BY_MODELS)('라이선스 원문 $license 파일이 있다', ({ license }) => {
    expect(existsSync(path.join(root, license)), `${license}를 지우지 마세요`).toBe(true);
  });
});
