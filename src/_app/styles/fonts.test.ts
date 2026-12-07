// 한글 글꼴 파일에 화면의 글자가 모두 들어 있는지 확인하는 테스트.
// 글꼴 스크립트를 --check로 실행해 결과에 OK가 있는지 봅니다. 화면 문구에 새 글자를 쓰고 pnpm fonts를 잊으면 여기서 실패합니다.
// (주석의 글자는 세지 않습니다. 문자열과 JSX 글자만 셉니다.)
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

describe('한글 웹 폰트', () => {
  it('화면 글자 파일에 소스의 한글·기호가 모두 들어 있다 (빠졌으면 pnpm fonts)', () => {
    const output = execFileSync('node', ['scripts/build-fonts.mjs', '--check'], {
      encoding: 'utf8',
    });
    expect(output).toContain('OK');
  });
});
