/*
 * 스크롤 진행도 ↔ 비행 타임라인 ↔ 연출 값을 잇는 파일(순수 함수만 있음).
 *
 * 인트로는 영상처럼 "시각(초)"으로 짜여 있습니다. 레퍼런스의 Blender 타임라인(public/models/phoenix-flight*.glb)이
 * 0~13초 동안 카메라·불사조·태양·깃털이 어디에 있을지 정해 둡니다. 이 파일은 두 가지를 합니다.
 *
 * 1. flightTime: 스크롤을 얼마나 내렸는지(0~1)를 타임라인 시각(0~13초)으로 바꿉니다.
 * 2. sampleTimeline: 그 시각에 불길·폭발·색 보정 같은 "연출 값"이 얼마인지 계산합니다.
 *
 * 시각표
 * - 0~1초: 날개를 화면 가득 보여 주는 첫 장면(표제)
 * - 1~10초: 태양을 향해 날아가는 비행(신화 → 얽힘 → 우주 → 전쟁)
 * - 10~11초: 태양에 닿아 터지고 우주가 어두워짐, 불사조가 불길에 싸여 빛 속으로 솟음
 * - 11.2~12.4초: 그 자리에서 깃털 하나가 내려옴
 * - 12.4~13초: 깃털이 로고가 됨
 */
import { CHAPTERS, FINALE_LENGTH, HERO_LENGTH } from './chapters';
import { clamp01, lerp, smoothstep } from './math';

/** 타임라인의 마지막 시각(초). */
export const FLIGHT_END = 13;

/**
 * 장이 시작할 때의 타임라인 시각(초). 표제·신화·얽힘·우주·전쟁·결말 순서입니다.
 * 장의 스크롤 길이(chapters.ts)를 바꿔도 "그 장에 들어설 때 몇 초인지"는 이 표가 지킵니다.
 */
const CHAPTER_TIMES = [0, 1, 3, 5.2, 7.6, 10] as const;

/**
 * 결말 장 안의 키: [장 안에서의 비율, 시각].
 * 닿고 터지는 순간(10~11초)은 장의 22%만 쓰고, 깃털이 내려오는 동안(11~12.4초)은 60%를 써서 천천히 보여 줍니다.
 * 타입 `readonly (readonly [number, number])[]`은 "숫자 두 개짜리 쌍(튜플)의 읽기 전용 배열"입니다.
 */
const FINALE_KEYS: readonly (readonly [number, number])[] = [
  [0, 10],
  [0.22, 11],
  [0.82, 12.4],
  [1, FLIGHT_END],
];

/**
 * 장 길이들로 [스크롤 진행도(0~1), 시각(초)] 키 목록을 만듭니다.
 * @param lengths 장마다의 길이(svh)
 * @param viewport 화면 하나의 길이(svh). 끝까지 스크롤한 거리는 전체 길이에서 화면 하나를 뺀 만큼입니다.
 */
function scrollKeys(lengths: readonly number[], viewport = 100) {
  // 장마다 시작 위치(앞 장들의 길이를 모두 더한 값)를 구합니다.
  const starts: number[] = [];
  let total = 0;
  for (const length of lengths) {
    starts.push(total);
    total += length;
  }
  // 실제로 스크롤되는 최대 거리. 0으로 나누지 않도록 최소 1로 둡니다.
  const max = Math.max(1, total - viewport);
  // 마지막 장(결말)이 시작하는 위치.
  const finaleStart = starts[starts.length - 1];
  // 결말을 뺀 장들: 시작 위치를 진행도(0~1)로 바꾸고 CHAPTER_TIMES의 시각과 짝짓습니다.
  const keys: [number, number][] = starts.slice(0, -1).map((start, i) => [start / max, CHAPTER_TIMES[i]]);
  // 결말 장: 장 안에서의 비율을 전체 진행도로 바꿔 키를 더합니다. for…of와 구조 분해로 쌍을 ratio, time으로 꺼냅니다.
  for (const [ratio, time] of FINALE_KEYS) keys.push([Math.min(1, (finaleStart + (max - finaleStart) * ratio) / max), time]);
  return keys;
}

// 표제 + 이야기 장들 + 결말의 길이. …(전개 문법)는 배열을 풀어서 끼워 넣습니다.
const LENGTHS = [HERO_LENGTH, ...CHAPTERS.map((chapter) => chapter.length), FINALE_LENGTH];
// 모듈을 처음 불러올 때 한 번만 계산해 둡니다(매 프레임 다시 만들지 않음).
const KEYS = scrollKeys(LENGTHS);

/**
 * 처음부터 끝까지 스크롤하는 거리가 화면 몇 개 분량인지.
 * 장면이 스크롤 속도를 "초당 화면 몇 개"로 바꿔 시야각을 넓힐 때 씁니다. reduce는 배열을 하나의 값(여기서는 합)으로 접습니다.
 */
export const SCROLL_SCREENS = Math.max(1, (LENGTHS.reduce((sum, length) => sum + length, 0) - 100) / 100);

/** 스크롤 진행도(0~1)를 타임라인 시각(초)으로 바꿉니다. 키와 키 사이는 직선으로 잇습니다. */
export function flightTime(progress: number) {
  // 범위를 벗어난 값(브라우저의 튕김 스크롤 등)은 0~1로 자릅니다.
  const p = clamp01(progress);
  // p가 어느 두 키 사이에 있는지 앞에서부터 찾습니다.
  for (let i = 1; i < KEYS.length; i += 1) {
    const [p1, t1] = KEYS[i];
    if (p <= p1) {
      const [p0, t0] = KEYS[i - 1];
      // 두 키 사이에서 p가 간 비율만큼 시각을 섞습니다. 두 키의 진행도가 같으면(0으로 나누게 되면) 뒤 키의 시각을 씁니다.
      return p1 > p0 ? lerp(t0, t1, (p - p0) / (p1 - p0)) : t1;
    }
  }
  return FLIGHT_END;
}

/** 장면 색 보정의 한 단계: 신화(따뜻한 진홍) → 우주(깊은 자줏빛) → 전쟁(뜨겁고 대비 강함) → 결말(어둠 속 진홍). */
export interface Grade {
  /** 어두운 부분에 섞는 색. */
  /** 어두운 부분에 섞는 색(RGB, 0~1). */
  shadow: [number, number, number];
  /** 밝은 부분에 곱하는 색. */
  /** 밝은 부분에 곱하는 색(RGB). 1보다 크면 그 색이 더 밝아집니다. */
  highlight: [number, number, number];
  // 채도(1이 원래)와 노출(1이 원래 밝기).
  saturation: number;
  exposure: number;
}

/** [시각(초), 그때의 색 보정] 목록. 시각 사이는 sampleGrade가 부드럽게 섞습니다. */
const GRADES: readonly (readonly [number, Grade])[] = [
  [0, { shadow: [0.05, 0.004, 0.012], highlight: [1.06, 0.93, 0.86], saturation: 1.05, exposure: 1.05 }],
  [3, { shadow: [0.04, 0.006, 0.03], highlight: [1.04, 0.9, 0.9], saturation: 1.08, exposure: 1 }],
  [5.6, { shadow: [0.02, 0.008, 0.05], highlight: [1, 0.88, 0.95], saturation: 1.12, exposure: 0.98 }],
  [8.2, { shadow: [0.07, 0.004, 0.008], highlight: [1.12, 0.86, 0.8], saturation: 1.18, exposure: 1.04 }],
  [10.6, { shadow: [0.012, 0.004, 0.02], highlight: [1.08, 0.92, 0.9], saturation: 1.1, exposure: 1 }],
];

/**
 * time초의 색 보정을 구해 out에 씁니다.
 * 새 객체를 돌려주지 않고 받은 객체(out)를 고치는 까닭: 초당 60번 불리므로 매번 객체를 만들면 쓰레기(GC)가 쌓여 프레임이 끊깁니다.
 */
function sampleGrade(time: number, out: Grade) {
  // time이 들어 있는 구간(i-1번째와 i번째 키 사이)을 찾습니다.
  let i = 1;
  while (i < GRADES.length - 1 && GRADES[i][0] < time) i += 1;
  const [t0, a] = GRADES[i - 1];
  const [t1, b] = GRADES[i];
  // 구간 안에서 얼마나 왔는지(0~1, 양 끝이 부드러움).
  const k = smoothstep(t0, t1, time);
  // RGB 세 칸을 하나씩 섞습니다.
  for (let c = 0; c < 3; c += 1) {
    out.shadow[c] = lerp(a.shadow[c], b.shadow[c], k);
    out.highlight[c] = lerp(a.highlight[c], b.highlight[c], k);
  }
  out.saturation = lerp(a.saturation, b.saturation, k);
  out.exposure = lerp(a.exposure, b.exposure, k);
}

/** 어느 한 순간의 연출 값 묶음. 값은 대부분 0(아직 아님)~1(완전히)입니다. */
export interface SceneState {
  /** 타임라인 시각(초). */
  time: number;
  /** 우주의 깊이: 성운이 짙어지고 은하가 드러나는 정도. */
  cosmos: number;
  /** 전쟁: 유성우가 쏟아지는 정도. */
  war: number;
  /** 태양에 다가가며 불사조에 불이 붙는 정도. */
  burn: number;
  /** 불사조가 태양에 닿아 터지는 정도(섬광·충격파). */
  nova: number;
  /** 폭발 순간 화면이 흔들리는 세기(0~1). */
  shake: number;
  /** 불사조가 빛 속에서 불씨로 흩어지는 정도. */
  dissolve: number;
  /** 작은 깃털이 터진 자리에서 흩어지는 정도. */
  fall: number;
  /** 내려오는 깃털의 빛 무리와 빛줄기. */
  featherGlow: number;
  /** 깃털이 내려앉은 자리에 로고가 나타나는 정도. */
  logo: number;
  /** 불사조 뒤로 흩날리는 불티 꼬리의 세기(0~1). */
  trail: number;
  /** 별·먼지가 스쳐 가는 속도감. */
  flight: number;
  // 그 순간의 색 보정.
  grade: Grade;
}

/** 처음 상태(모두 0)의 연출 값 묶음을 만듭니다. 장면은 이것을 하나만 만들어 매 프레임 다시 씁니다. */
export function createSceneState(): SceneState {
  return {
    time: 0,
    cosmos: 0,
    war: 0,
    burn: 0,
    nova: 0,
    shake: 0,
    dissolve: 0,
    fall: 0,
    featherGlow: 0,
    logo: 0,
    trail: 0,
    flight: 0,
    grade: { shadow: [0, 0, 0], highlight: [1, 1, 1], saturation: 1, exposure: 1 },
  };
}

/**
 * 타임라인 시각에서 그 순간의 연출 값을 계산합니다.
 * 카메라·불사조·태양·깃털의 "위치"는 타임라인 파일(glb)이 정하고, 여기서는 그 위에 얹는 빛·불길·폭발·색 보정만 정합니다.
 * 매 프레임 부르므로 out을 넘기면 새 객체를 만들지 않고 그 안에 씁니다(넘기지 않으면 새로 만듦).
 */
export function sampleTimeline(time: number, out: SceneState = createSceneState()): SceneState {
  // 시각을 0~13초로 자릅니다.
  const t = Math.min(FLIGHT_END, Math.max(0, time));
  out.time = t;
  // 아래 식은 모두 같은 꼴입니다. smoothstep(시작, 끝, t): 그 구간에서 0 → 1로 오름. (1 - smoothstep(…))을 곱하면 뒤 구간에서 다시 사라집니다.
  out.cosmos = smoothstep(2.4, 6, t);
  out.war = smoothstep(7.4, 8.4, t) * (1 - smoothstep(9.9, 10.5, t));
  out.burn = smoothstep(8.4, 10.1, t);
  out.nova = smoothstep(10.1, 10.9, t);
  // nova가 0 → 1로 가는 동안 sin(0~π)은 0 → 1 → 0으로 다녀옵니다. 제곱해서 가운데(폭발이 가장 셀 때)만 뾰족하게 흔들리게 합니다.
  const blast = Math.sin(out.nova * Math.PI);
  out.shake = blast * blast;
  out.dissolve = smoothstep(10.8, 11.35, t);
  out.fall = smoothstep(10.15, 11.7, t);
  out.featherGlow = smoothstep(11.1, 11.6, t) * (1 - smoothstep(12.5, 12.95, t));
  out.logo = smoothstep(12.45, 12.95, t);
  out.flight = smoothstep(0.6, 1.4, t) * (1 - smoothstep(10.6, 11.2, t));
  // 꼬리 불티: 비행 중에만(flight), 불이 붙을수록 세게(0.3 → 1), 불사조가 흩어지면 함께 사라집니다.
  out.trail = out.flight * lerp(0.3, 1, out.burn) * (1 - out.dissolve);
  sampleGrade(t, out.grade);
  return out;
}
