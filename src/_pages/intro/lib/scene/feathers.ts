// 불사조가 터진 자리에서 흩어지는 작은 깃털들. 내려오는 큰 깃털은 crystalFeather.ts가 맡습니다.
import {
  BufferAttribute,
  type BufferGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  type Object3D,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { featherFragment, featherVertex } from '../shaders';
import { disposeObject } from './disposer';

/**
 * 깃털 모델에서 이름이 prefix로 시작하는 부품을 한 덩어리로 합칩니다.
 * 밑동을 원점, 길이를 1로 맞춰(정규화) 셰이더가 크기·방향을 마음대로 정할 수 있게 합니다.
 */
export function extractFeather(root: Object3D, prefix: string) {
  root.updateMatrixWorld(true);
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const point = new Vector3();
  const direction = new Vector3();
  // 부품마다 점(position)과 면의 방향(normal)을 "월드 좌표"로 바꿔 한 배열에 이어 붙입니다.
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh || !mesh.name.startsWith(prefix)) return;
    const position = mesh.geometry.getAttribute('position');
    // glTF에는 노멀이 없을 수도 있습니다(교체 모델). 그때는 면에서 계산합니다. 원본은 뽑은 뒤 버리므로 고쳐도 됩니다.
    if (!mesh.geometry.hasAttribute('normal')) mesh.geometry.computeVertexNormals();
    const normal = mesh.geometry.getAttribute('normal');
    const index = mesh.geometry.getIndex();
    const offset = positions.length / 3;
    for (let i = 0; i < position.count; i += 1) {
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      direction.fromBufferAttribute(normal, i).transformDirection(mesh.matrixWorld);
      positions.push(point.x, point.y, point.z);
      normals.push(direction.x, direction.y, direction.z);
    }
    // 삼각형 번호는 앞에 붙인 점 개수(offset)만큼 밀어 적습니다.
    if (index) for (let i = 0; i < index.count; i += 1) indices.push(index.getX(i) + offset);
  });
  if (positions.length === 0) throw new Error(`깃털 부품을 찾지 못했습니다: ${prefix}`);
  // 세로 범위(minY~maxY)와 가로·깊이의 평균을 구합니다.
  let minY = Infinity;
  let maxY = -Infinity;
  let sumX = 0;
  let sumZ = 0;
  for (let i = 0; i < positions.length; i += 3) {
    minY = Math.min(minY, positions[i + 1]);
    maxY = Math.max(maxY, positions[i + 1]);
    sumX += positions[i];
    sumZ += positions[i + 2];
  }
  const count = positions.length / 3;
  // 가운데로 옮기고 길이로 나눠, 밑동이 0·끝이 1이 되게 합니다. `|| 1`은 길이가 0일 때 0으로 나누지 않으려는 것입니다.
  const length = maxY - minY || 1;
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = (positions[i] - sumX / count) / length;
    positions[i + 1] = (positions[i + 1] - minY) / length;
    positions[i + 2] = (positions[i + 2] - sumZ / count) / length;
  }
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setIndex(indices);
  return geometry;
}

/** 같은 깃털 모양을 여러 장 그리도록 인스턴스 속성(씨앗)을 붙인 지오메트리를 만듭니다. 모양 버퍼는 복사하지 않고 함께 씁니다. */
function instances(shape: BufferGeometry, seeds: number[]) {
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(shape.getIndex());
  geometry.setAttribute('position', shape.getAttribute('position'));
  geometry.setAttribute('normal', shape.getAttribute('normal'));
  geometry.setAttribute('aSeed', new InstancedBufferAttribute(Float32Array.from(seeds), 1));
  geometry.instanceCount = seeds.length;
  return geometry;
}

/** 작은 깃털 묶음을 만듭니다. 모양 두 가지(feather_a, feather_b)를 번갈아 씁니다. */
export function createFeathers(gltf: GLTF, options: { count: number; uTime: { value: number } }) {
  const uniforms = {
    uTime: options.uTime,
    uFall: { value: 0 },
    uSun: { value: new Vector2(0, 2) },
    uAspect: { value: 1 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: featherVertex,
    fragmentShader: featherFragment,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: DoubleSide,
  });
  // 기본 모델은 두 모양(feather_a, feather_b)을 갖습니다. 그 이름이 없는 교체 모델은 모든 메시를 한 모양으로 두 묶음에 씁니다(빈 접두사는 모든 이름과 맞음).
  let named = false;
  gltf.scene.traverse((object) => {
    if (object.name.startsWith('feather_a')) named = true;
  });
  const shapes = named
    ? [extractFeather(gltf.scene, 'feather_a'), extractFeather(gltf.scene, 'feather_b')]
    : [extractFeather(gltf.scene, ''), extractFeather(gltf.scene, '')];
  // 원본 모델은 그리지 않으므로 모양만 뽑아낸 뒤 바로 놓아 줍니다.
  disposeObject(gltf.scene);

  // 깃털마다의 씨앗. 황금비(0.618…)를 곱한 소수 부분은 0~1에 고르게 퍼져, 깃털이 한곳에 몰리지 않습니다. 홀·짝 번호로 두 모양에 나눕니다.
  const seedsOf = (variant: number) => {
    const seeds: number[] = [];
    for (let i = 1 + variant; i < options.count; i += 2) seeds.push((i * 0.61803398875) % 1);
    return seeds;
  };
  const geometries = [instances(shapes[0], seedsOf(0)), instances(shapes[1], seedsOf(1))];
  const meshes = geometries.map((geometry) => {
    const mesh = new Mesh(geometry, material);
    // 화면 밖 판정을 끄고(위치는 셰이더가 정함), 그리는 순서를 정하고, 때가 될 때까지 숨깁니다.
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    mesh.visible = false;
    return mesh;
  });

  return {
    meshes,
    uniforms,
    /** 진행 값(0~1)에 따라 깃털을 보이거나 숨깁니다. 흩어지는 동안(0~0.62)에만 그립니다. */
    setVisibility(fall: number) {
      const small = fall > 0 && fall < 0.62;
      meshes.forEach((mesh) => {
        mesh.visible = small;
      });
    },
    dispose() {
      geometries.forEach((geometry) => geometry.dispose());
      shapes.forEach((shape) => shape.dispose());
      material.dispose();
    },
  };
}

export type Feathers = ReturnType<typeof createFeathers>;
