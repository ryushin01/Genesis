// 가까운 별과 우주 먼지(점 입자). 3D 공간에 놓아, 카메라가 날아갈 때 가까운 것일수록 빨리 지나가는 "시차"를 냅니다.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, type Vector3 } from 'three';
import { starFragment, starVertex } from '../shaders';

/**
 * 씨앗이 같으면 언제나 같은 수열을 내는 난수 생성기(xorshift32).
 * Math.random은 실행할 때마다 달라 별자리가 매번 바뀌고, 화면 캡처 검사도 흔들립니다. 씨앗을 고정해 장면을 다시 만들어도 같게 합니다.
 */
export function seededRandom(seed: number) {
  // >>> 0: 32비트 부호 없는 정수로 바꿉니다. 씨앗이 0이면 수열이 0에 머물러서 1로 바꿉니다.
  let state = seed >>> 0 || 1;
  return () => {
    // 비트를 밀고(<<, >>>) 섞는(^= XOR) 세 줄이 xorshift의 전부입니다.
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    // 2³²로 나눠 0 이상 1 미만의 수로 만듭니다.
    return (state >>> 0) / 4294967296;
  };
}

/** 비행 경로(x축)를 둘러싼 원통 껍질(안 반지름 inner ~ 바깥 반지름 outer, 길이 from ~ to) 안의 한 점을 뽑습니다. */
function aroundPath(random: () => number, inner: number, outer: number, from: number, to: number): [number, number, number] {
  const angle = random() * Math.PI * 2;
  // 반지름을 그냥 뽑으면 가운데에 몰립니다. 제곱근을 써서 넓이에 고르게 퍼지게 합니다.
  const radius = Math.sqrt(inner * inner + random() * (outer * outer - inner * inner));
  return [from + random() * (to - from), Math.cos(angle) * radius, Math.sin(angle) * radius];
}

/**
 * 별과 먼지를 만듭니다. 종류(aKind): 0 = 별, 1 = 먼지.
 * 아주 먼 별은 배경 셰이더가 시선 방향으로 그리고, 여기서는 시차가 보이는 가까운 것만 다룹니다.
 */
export function createStarfield(
  counts: { near: number; mid: number; dust: number },
  uTime: { value: number },
  uHighlight: { value: Vector3 },
) {
  // 고정된 씨앗(날짜 20261127).
  const random = seededRandom(20261127);
  const total = counts.near + counts.mid + counts.dust;
  // Float32Array: 숫자만 담는 고정 길이 배열. GPU에 그대로 넘길 수 있습니다. 점 하나에 x, y, z 세 칸씩 씁니다.
  const positions = new Float32Array(total * 3);
  const seeds = new Float32Array(total);
  const kinds = new Float32Array(total);
  let i = 0;
  // 점 하나를 배열에 넣는 작은 함수.
  const put = (point: [number, number, number], kind: number) => {
    positions.set(point, i * 3);
    seeds[i] = random();
    kinds[i] = kind;
    i += 1;
  };
  // 먼 별(반지름 40~110), 가까운 별(9~40), 먼지(0.4~9) 순으로 채웁니다.
  for (let n = 0; n < counts.mid; n += 1) put(aroundPath(random, 40, 110, -80, 90), 0);
  for (let n = 0; n < counts.near; n += 1) put(aroundPath(random, 9, 40, -60, 60), 0);
  for (let n = 0; n < counts.dust; n += 1) put(aroundPath(random, 0.4, 9, -45, 40), 1);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new BufferAttribute(seeds, 1));
  geometry.setAttribute('aKind', new BufferAttribute(kinds, 1));
  const uniforms = {
    uTime,
    uHighlight,
    uScale: { value: 600 },
    uMaxPoint: { value: 24 },
    uPixelRatio: { value: 1 },
    uDust: { value: 1 },
    uStars: { value: 1 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: starVertex,
    fragmentShader: starFragment,
    // 더하기 혼합이라 겹칠수록 밝아지고, 깊이를 남기지 않아 서로 가리지 않습니다.
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 1;
  return {
    points,
    uniforms,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
