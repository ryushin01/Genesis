// 교체 모델 고르기 테스트. public/models/custom 폴더의 파일 이름 목록에서 부품별 주소를 제대로 고르는지 확인합니다.
import { describe, expect, it } from 'vitest';
import { CUSTOM_MODEL_DIR, pickCustomModels } from './customModels';

describe('pickCustomModels', () => {
  it('부품 이름과 같은 .glb·.gltf 파일을 그 부품의 주소로 고른다', () => {
    expect(pickCustomModels(['phoenix.glb', 'logo.gltf', 'crystal-feather.glb', 'feathers.GLB'])).toEqual({
      phoenix: `${CUSTOM_MODEL_DIR}/phoenix.glb`,
      logo: `${CUSTOM_MODEL_DIR}/logo.gltf`,
      crystalFeather: `${CUSTOM_MODEL_DIR}/crystal-feather.glb`,
      feathers: `${CUSTOM_MODEL_DIR}/feathers.GLB`,
    });
  });

  it('같은 부품에 둘 다 있으면 한 파일로 끝나는 .glb를 고른다', () => {
    expect(pickCustomModels(['phoenix.gltf', 'phoenix.glb']).phoenix).toBe(`${CUSTOM_MODEL_DIR}/phoenix.glb`);
  });

  it('부품 이름이 아니거나 glTF가 아닌 파일, 라이선스 글은 무시한다', () => {
    expect(pickCustomModels(['bird.glb', 'phoenix.fbx', 'phoenix-license.txt', 'phoenix.bin', '.gitkeep'])).toEqual({});
  });

  it('폴더 주소는 public 기준의 /models/custom이다', () => {
    expect(CUSTOM_MODEL_DIR).toBe('/models/custom');
  });
});
