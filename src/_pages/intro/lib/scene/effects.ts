// 입자 효과 둘: 전쟁 장면의 유성우와 불사조 뒤의 불티 꼬리. 움직임은 모두 셰이더가 계산합니다(자바스크립트는 값만 넘김).
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';
import { cometFragment, cometVertex, meteorFragment, meteorVertex, trailFragment, trailVertex } from '../shaders';

// Record<string, V>: "문자열 키에 V 값"인 객체의 타입.
type SkyUniforms = Record<string, { value: unknown }>;

/**
 * 전쟁 장면에 쏟아지는 유성우(유성과 혜성)를 만듭니다.
 * 배경과 함께 불사조보다 먼저 그려, 불사조 뒤의 하늘을 지나갑니다. 꼭짓점 셰이더가 화면 좌표를 바로 내므로 카메라와 상관없습니다.
 * 화면 비율(uAspect)과 CSS 한 픽셀의 크기(uPixel)는 화면 크기가 바뀔 때, 태양 자리(uSun)와 흔들림(uShift)은 매 프레임 넣습니다.
 */
export function createMeteorShower(meteorCount: number, cometCount: number, uTime: { value: number }) {
  const uniforms = {
    uTime,
    uIntensity: { value: 0 },
    uAspect: { value: 1.6 },
    uPixel: { value: 1 / 900 },
    uShift: { value: new Vector2() },
    uSun: { value: new Vector2(0, 0.24) },
  };
  // 유성과 혜성은 모양(셰이더)만 다르고 같은 유니폼을 봅니다.
  const meteors = createSkyQuads(meteorCount, uniforms, meteorVertex, meteorFragment);
  const comets = createSkyQuads(cometCount, uniforms, cometVertex, cometFragment);
  const group = new Group().add(meteors.mesh, comets.mesh);
  // 전쟁 장면이 올 때까지 숨겨 둡니다.
  group.visible = false;
  return {
    group,
    uniforms,
    dispose() {
      meteors.dispose();
      comets.dispose();
    },
  };
}

/**
 * 하늘에 얹는 사각형 묶음을 만듭니다. "인스턴싱": 사각형 하나의 모양을 count번 되풀이해 한 번의 명령으로 그립니다.
 * 사각형의 x는 머리(0)에서 꼬리 끝(1)까지, y는 폭 방향(-1~1)이고, 크기와 방향은 셰이더가 정합니다.
 */
function createSkyQuads(count: number, uniforms: SkyUniforms, vertexShader: string, fragmentShader: string) {
  const geometry = new InstancedBufferGeometry();
  // 삼각형 두 개로 사각형 하나(꼭짓점 4개, 번호 6개).
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3));
  // 인스턴스마다 다른 값(씨앗). 0~1을 고르게 나눈 칸마다 하나씩 뽑아, 여러 개가 같은 때·같은 자리에 몰리지 않게 합니다.
  const seeds = Float32Array.from({ length: count }, (_, i) => (i + Math.random()) / count);
  geometry.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 1));
  geometry.instanceCount = count;
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    // 빛이라 색을 더해 섞고(Additive), 깊이는 쓰지 않습니다(그리는 순서로 앞뒤를 정함: 배경 다음, 불사조 앞).
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    // 유성은 사각형을 진행 방향의 반대로(꼬리 쪽으로) 펼쳐 앞뒤가 뒤집히므로, 뒷면도 그립니다.
    side: DoubleSide,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return {
    mesh,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** 점 count개의 지오메트리를 만듭니다. 점마다 위치와 난수 씨앗(aSeed)을 붙입니다. */
function seededPoints(count: number, position: (i: number) => [number, number, number]) {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    positions.set(position(i), i * 3);
    seeds[i] = Math.random();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new BufferAttribute(seeds, 1));
  return geometry;
}

/**
 * 불사조 날개 뒤로 흩날리는 불티 꼬리를 만듭니다. 불사조가 있는 장면에 넣고, 몸에 가려지도록 깊이 검사를 합니다.
 * 점들은 모두 원점에 두고, 셰이더가 씨앗과 시각으로 저마다의 위치를 계산합니다.
 */
export function createTrail(count: number, uTime: { value: number }, span: number) {
  const uniforms = {
    uTime,
    uIntensity: { value: 0 },
    uScale: { value: 300 },
    uMaxPoint: { value: 24 },
    uSpan: { value: span },
    uOrigin: { value: new Vector3() },
    uBack: { value: new Vector3(0, 0.12, 1).normalize() },
    uRight: { value: new Vector3(1, 0, 0) },
    uUp: { value: new Vector3(0, 1, 0) },
  };
  const geometry = seededPoints(count, () => [0, 0, 0]);
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: trailVertex,
    fragmentShader: trailFragment,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 1;
  points.visible = false;
  return {
    points,
    uniforms,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
