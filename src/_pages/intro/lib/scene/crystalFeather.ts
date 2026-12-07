// 불사조가 변해 내려오는 큰 결정 깃털 하나.
import { Group, Mesh, type ShaderMaterial } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { type BirdUniforms, createCrystalMaterial } from './bird';
import { disposeObject } from './disposer';

/**
 * 결정 깃털을 만듭니다(레퍼런스 feather.glb). 위치·자세·크기는 타임라인의 Feather 노드를 따르고,
 * 레퍼런스와 같이 위아래로 천천히 흔들리며 제 축으로 3초에 한 바퀴 돕니다. 불사조와 같은 진홍 결정 재질을 씁니다.
 */
export function createCrystalFeather(gltf: Pick<GLTF, 'scene'>, uniforms: BirdUniforms) {
  const model = gltf.scene;
  const material: ShaderMaterial = createCrystalMaterial(uniforms);
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    // 원래 재질은 쓰지 않으므로 놓아 주고 결정 재질로 바꿉니다.
    if (!Array.isArray(object.material)) object.material.dispose();
    object.material = material;
    object.frustumCulled = false;
  });
  // 두 겹으로 감쌉니다. 바깥(group)은 타임라인이 정한 위치·자세, 안쪽(spin)은 제자리 회전을 맡아 서로 섞이지 않습니다.
  const spin = new Group();
  spin.add(model);
  const group = new Group();
  group.add(spin);
  // 받자마자 보이지 않게 숨겨 둡니다. 장면이 때가 되면 켭니다.
  group.visible = false;
  return {
    group,
    uniforms,
    /** 타임라인 값을 넣은 "뒤에" 부릅니다(그 위치에 흔들림을 더하므로). time은 장면 시각(초)입니다. */
    update(time: number) {
      // sin은 -1~1을 오가므로 위아래로 0.1만큼 천천히 흔들립니다.
      group.position.y += Math.sin(time) * 0.1;
      // 2π(한 바퀴) × time / 3 = 3초에 한 바퀴.
      spin.rotation.y = (time * Math.PI * 2) / 3;
    },
    dispose() {
      material.dispose();
      disposeObject(model);
    },
  };
}

export type CrystalFeather = ReturnType<typeof createCrystalFeather>;
