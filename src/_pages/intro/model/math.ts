/*
 * 장면 수학 함수 모음.
 *
 * 인트로의 3D 장면, 스크롤 타임라인, 글자 투명도 계산이 함께 쓰는 아주 작은 함수들입니다.
 * 모두 "순수 함수"입니다. 같은 값을 넣으면 언제나 같은 값이 나오고 바깥의 어떤 것도 바꾸지 않습니다.
 * 그래서 브라우저 없이도 단위 테스트(math.test.ts)로 쉽게 확인할 수 있습니다.
 */

/**
 * 값을 0과 1 사이에 가둡니다(clamp = 죄다, 01 = 0~1).
 * Math.max(0, v)로 0보다 작은 값을 0으로 올리고, Math.min(1, …)으로 1보다 큰 값을 1로 내립니다.
 * 예: clamp01(-0.5) → 0, clamp01(0.25) → 0.25, clamp01(3) → 1
 */
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * 선형 보간(linear interpolation). a에서 b까지 가는 길에서 t(0~1)만큼 간 지점의 값입니다.
 * t가 0이면 a, 1이면 b, 0.5면 딱 가운데입니다. 예: lerp(2, 6, 0.25) → 3
 */
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * 0~1 값을 "천천히 출발 → 가운데에서 빠르게 → 천천히 도착"하는 곡선으로 바꿉니다.
 * 식 t²(3 − 2t)는 셰이더의 smoothstep(0, 1, t)와 같습니다. 움직임이 뚝 끊기지 않고 부드럽게 보이게 할 때 씁니다.
 */
export const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * 구간(edge0~edge1) 안에서 0 → 1로 부드럽게 오르는 값. 구간 앞에서는 0, 뒤에서는 1입니다.
 * 예: smoothstep(10, 11, 시각)은 10초 전에는 0, 11초 뒤에는 1, 그 사이에는 부드럽게 오릅니다.
 */
export function smoothstep(edge0: number, edge1: number, v: number) {
  // 안쪽부터 읽습니다. ① (v - edge0) / (edge1 - edge0): v가 구간의 몇 %쯤인지 구합니다.
  // ② clamp01: 구간 밖의 값을 0 또는 1로 자릅니다. ③ ease: 양 끝을 부드럽게 다듬습니다.
  return ease(clamp01((v - edge0) / (edge1 - edge0)));
}
