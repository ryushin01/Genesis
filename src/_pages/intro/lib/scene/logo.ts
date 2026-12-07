// 마지막에 나타나는 불사조 로고(3D 모델).
import { Box3, Color, Group, type Material, type Mesh, MeshLambertMaterial, type MeshStandardMaterial, Vector3 } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { lerp } from '../../model/math';
import { disposeObject } from './disposer';

/** 로고를 만듭니다. 깃털이 내려앉은 자리에 나타나며, 색을 #8B0000 계열로 옮기고 빛을 받아 입체감이 나게 합니다. */
export function createLogo(gltf: Pick<GLTF, 'scene'>) {
  const model = gltf.scene;
  // 모델을 감싸는 상자를 구해, 그 가운데가 원점에 오도록 옮깁니다(가운데를 축으로 돌리려고).
  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  model.position.copy(box.getCenter(new Vector3())).multiplyScalar(-1);

  const materials: MeshLambertMaterial[] = [];
  const replaced: Material[] = [];
  model.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    const source = mesh.material as MeshStandardMaterial;
    replaced.push(source);
    // 원래 색의 밝기(사람 눈에 맞춘 가중 평균)를 구해, 어두운 적색 ~ 밝은 적색 사이로 옮깁니다. 색은 버리고 명암만 살립니다.
    const lum = Math.min(1, (source.color.r * 0.3 + source.color.g * 0.59 + source.color.b * 0.11) / 0.32);
    const color = new Color(lerp(0.3, 0.86, lum), lerp(0, 0.08, lum), lerp(0, 0.05, lum));
    // MeshLambertMaterial: 빛을 받는 가장 가벼운 재질. 처음에는 투명(opacity 0)하게 두고 나타날 때 올립니다.
    const material = new MeshLambertMaterial({ color, emissive: color.clone().multiplyScalar(0.35), transparent: true, opacity: 0 });
    mesh.material = material;
    mesh.frustumCulled = false;
    materials.push(material);
  });
  // 원래 재질은 한 번도 그리지 않았으므로 바로 놓아 줍니다.
  replaced.forEach((material) => material.dispose());

  const group = new Group();
  group.add(model);
  group.renderOrder = 4;
  group.visible = false;
  // 화면에서 일정한 크기로 보이게 높이 기준으로 배율을 정합니다.
  const baseScale = 2.8 / Math.max(size.y, 1e-6);
  // 지난번에 쓴 값을 기억해, 달라졌을 때만 재질을 고칩니다.
  let lastAppear = -1;

  return {
    group,
    /**
     * 로고의 모습을 고칩니다. appear(0~1)만큼 돌며 커지면서 나타나고, 다 나타난 뒤에는 천천히 흔들립니다.
     * @param x, y 놓을 자리(고정 카메라의 장면 좌표)
     */
    update(appear: number, time: number, x: number, y: number) {
      group.visible = appear > 0.001;
      if (!group.visible) return;
      group.scale.setScalar(baseScale * (0.4 + appear * 0.6));
      group.position.set(x, y, 0);
      // (1 - appear) * 2.4: 나타나는 동안 돌아 들어옴. sin(…) * 0.12: 다 나타난 뒤의 느린 흔들림.
      group.rotation.y = (1 - appear) * 2.4 + Math.sin(time * 0.4) * 0.12;
      if (appear !== lastAppear) {
        lastAppear = appear;
        materials.forEach((material) => {
          material.opacity = appear;
        });
      }
    },
    dispose() {
      disposeObject(model);
    },
  };
}

export type Logo = ReturnType<typeof createLogo>;
