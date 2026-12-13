// 교체 모델 폴더 읽기 테스트. 임시 폴더에 파일을 넣고 부품별 주소를 고르는지, 폴더가 없어도 빈 결과로 끝나는지 확인합니다.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readCustomModels } from './readCustomModels';

let dir = '';

afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = '';
});

describe('readCustomModels', () => {
  it('폴더에 넣은 glTF 파일을 부품별 주소로 돌려준다', () => {
    dir = mkdtempSync(join(tmpdir(), 'genesis-models-'));
    writeFileSync(join(dir, 'phoenix.glb'), '');
    writeFileSync(join(dir, 'logo.gltf'), '{}');
    expect(readCustomModels(dir)).toEqual({ phoenix: '/models/custom/phoenix.glb', logo: '/models/custom/logo.gltf' });
  });

  it('폴더가 없으면 교체 모델 없이 빈 결과를 돌려준다', () => {
    expect(readCustomModels(join(tmpdir(), 'genesis-no-such-folder'))).toEqual({});
  });
});
