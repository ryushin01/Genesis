// 작은 깃털 묶음의 테스트. 상자 두 개짜리 가짜 깃털 모델로, 모양을 뽑아 길이 1로 맞추는지와 깃털을 두 모양에 나눠 담는지 확인합니다.
import { BoxGeometry, BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { createFeathers, extractFeather } from './feathers';

/** 이름이 feather_a, feather_b인 길쭉한 상자 둘과, 깃털이 아닌 메시 하나를 가진 가짜 모델. */
function fakeFeathers() {
  const scene = new Group();
  const a = new Mesh(new BoxGeometry(1, 4, 0.2), new MeshBasicMaterial());
  a.name = 'feather_a_1';
  a.position.set(3, 10, 0);
  const b = new Mesh(new BoxGeometry(0.5, 2, 0.1), new MeshBasicMaterial());
  b.name = 'feather_b_1';
  const other = new Mesh(new BoxGeometry(9, 9, 9), new MeshBasicMaterial());
  other.name = 'stand';
  scene.add(a, b, other);
  return scene;
}

/** 지오메트리의 y 좌표 범위. */
function rangeY(geometry: BufferGeometry) {
  const position = geometry.getAttribute('position');
  const ys = Array.from({ length: position.count }, (_, i) => position.getY(i));
  return [Math.min(...ys), Math.max(...ys)];
}

describe('extractFeather', () => {
  it('이름이 맞는 부품만 뽑아 밑동을 0, 길이를 1로 맞춘다', () => {
    const shape = extractFeather(fakeFeathers(), 'feather_a');
    // 상자 하나(꼭짓점 24개)만 들어 있고, 다른 메시(stand)는 섞이지 않습니다.
    expect(shape.getAttribute('position').count).toBe(24);
    const [min, max] = rangeY(shape);
    expect(min).toBeCloseTo(0);
    expect(max).toBeCloseTo(1);
    // 모델이 어디에 놓여 있었든 가로 가운데는 0입니다.
    const xs = Array.from({ length: 24 }, (_, i) => shape.getAttribute('position').getX(i));
    expect(xs.reduce((sum, x) => sum + x, 0)).toBeCloseTo(0);
    shape.dispose();
  });

  it('삼각형 번호가 없는 부품도 점만으로 뽑는다', () => {
    const scene = new Group();
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 2, 0, -1, 2, 0]), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
    const mesh = new Mesh(geometry, new MeshBasicMaterial());
    mesh.name = 'feather_a';
    scene.add(mesh);
    const shape = extractFeather(scene, 'feather_a');
    expect(shape.getAttribute('position').count).toBe(3);
    expect(shape.getIndex()?.count ?? 0).toBe(0);
  });

  it('부품을 찾지 못하면 이름을 담아 실패한다', () => {
    expect(() => extractFeather(new Group(), 'feather_x')).toThrow('feather_x');
  });
});

describe('createFeathers', () => {
  const create = () => createFeathers({ scene: fakeFeathers() } as unknown as GLTF, { count: 9, uTime: { value: 0 } });

  it('깃털을 두 모양에 번갈아 나눠 담고, 처음에는 숨겨 둔다', () => {
    const feathers = create();
    expect(feathers.meshes).toHaveLength(2);
    const counts = feathers.meshes.map((mesh) => (mesh.geometry as { instanceCount: number }).instanceCount);
    // 1번부터 8번까지 여덟 장을 홀·짝으로 나눕니다.
    expect(counts).toEqual([4, 4]);
    feathers.meshes.forEach((mesh) => expect(mesh.visible).toBe(false));
    const { material } = feathers.meshes[0];
    expect(material.side).toBe(DoubleSide);
    expect(material.depthTest).toBe(false);
    feathers.dispose();
  });

  it('부품 이름(feather_a·feather_b)이 없는 교체 모델은 모든 메시를 한 모양으로 써서 두 묶음을 만든다', () => {
    const scene = new Group();
    // glTF에 노멀이 없는 경우도 있어, 노멀 없는 지오메트리로 확인합니다.
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 2, 0, -1, 2, 0]), 3));
    scene.add(new Mesh(geometry, new MeshBasicMaterial()));
    const feathers = createFeathers({ scene } as unknown as GLTF, { count: 9, uTime: { value: 0 } });
    expect(feathers.meshes).toHaveLength(2);
    feathers.meshes.forEach((mesh) => expect(mesh.geometry.getAttribute('normal').count).toBe(3));
    feathers.dispose();
  });

  it('흩어지는 동안에만 보인다', () => {
    const feathers = create();
    const visible = () => feathers.meshes.every((mesh) => mesh.visible);
    feathers.setVisibility(0);
    expect(visible()).toBe(false);
    feathers.setVisibility(0.3);
    expect(visible()).toBe(true);
    feathers.setVisibility(0.7);
    expect(visible()).toBe(false);
    feathers.dispose();
  });

  it('장면의 시간을 함께 본다', () => {
    const uTime = { value: 0 };
    const feathers = createFeathers({ scene: fakeFeathers() } as unknown as GLTF, { count: 4, uTime });
    expect(feathers.uniforms.uTime).toBe(uTime);
    feathers.dispose();
  });
});
