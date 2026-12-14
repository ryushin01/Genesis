/*
 * 인트로 글자의 투명도 계산.
 *
 * 인트로는 장(section)마다 화면에 붙어 있는(sticky) 글이 있고, 스크롤에 따라 서서히 나타났다 사라집니다.
 * 이 파일은 "장을 얼마나 지나왔는지(0~1)"를 "글자 불투명도(0~1)"로 바꾸는 순수 함수 두 개와,
 * 장 바로가기·장 주소가 "그 장의 글이 다 보이는 자리"를 구하는 함수 하나입니다.
 * DOM을 만지지 않으므로 테스트하기 쉽고, 실제로 스타일에 쓰는 일은 IntroExperience가 합니다.
 */
import { clamp01, smoothstep } from './math';

/**
 * 장의 진행도(0 = 막 들어옴, 1 = 다 지나감)를 글자 불투명도로 바꿉니다.
 *
 * - 보통 장: 4~28% 구간에서 나타나고 76~96% 구간에서 사라집니다.
 * - 첫 장(first): 페이지를 열자마자 보여야 하므로 나타나는 과정이 없습니다.
 * - 마지막 장(last): 불사조가 태양에 닿고 깃털이 로고가 될 때까지 숨겼다가(78~95%) 나타난 뒤 사라지지 않습니다.
 *
 * 두 번째 인자 `{ first = false, last = false } = {}`는 "옵션 객체를 구조 분해하면서 기본값을 주는" 문법입니다.
 * 옵션을 통째로 생략해도(= {}) 되고, 일부만 줘도 됩니다.
 */
export function chapterReveal(progress: number, { first = false, last = false } = {}) {
  // 나타나는 정도(0~1). 삼항 연산자를 이어 써서 첫 장 → 마지막 장 → 보통 장 순서로 고릅니다.
  const fadeIn = first ? 1 : last ? smoothstep(0.78, 0.95, progress) : smoothstep(0.04, 0.28, progress);
  // 남아 있는 정도(1 → 0). smoothstep은 0 → 1로 오르므로 1에서 빼서 뒤집습니다.
  const fadeOut = last ? 1 : 1 - smoothstep(0.76, 0.96, progress);
  // 둘을 곱하면 "나타났고 아직 사라지지 않은" 정도가 됩니다.
  return fadeIn * fadeOut;
}

/**
 * 장(section) 요소의 위치로 그 장을 얼마나 지나왔는지(0~1) 구합니다.
 * @param top 요소의 위쪽이 화면 위에서 얼마나 떨어졌는지(getBoundingClientRect().top). 위로 지나가면 음수가 됩니다.
 * @param height 요소의 높이(장의 스크롤 길이)
 * @param viewport 화면 높이
 */
export function stickyProgress(top: number, height: number, viewport: number) {
  // 장 안에서 실제로 스크롤할 수 있는 거리. 장이 화면 하나만큼은 처음부터 보이므로 그만큼 뺍니다.
  const distance = height - viewport;
  // 스크롤할 거리가 없으면(동작 줄이기처럼 장이 짧을 때) 다 지난 것으로 보고, 아니면 올라간 거리(-top)의 비율을 0~1로 자릅니다.
  return distance <= 0 ? 1 : clamp01(-top / distance);
}

/**
 * 장 바로가기나 장 주소(/#chapter-war)로 갈 때 문서를 어디까지 내릴지 구합니다.
 * 표제(첫 장)는 맨 위, 결말(마지막 장)은 맨 아래(로고와 버튼이 보이는 곳), 나머지는 장의 한가운데입니다
 * (글은 장의 28~76% 구간에서 다 보입니다. 장의 맨 위에서는 아직 글이 나타나지 않습니다).
 * @param index 고른 장의 순서(0부터)
 * @param count 장의 개수
 * @param offsetTop 장의 위쪽이 문서 위에서 떨어진 거리
 * @param height 장의 높이(스크롤 길이)
 * @param viewport 화면 높이
 */
export function chapterScrollTop(index: number, count: number, offsetTop: number, height: number, viewport: number) {
  const ratio = index === 0 ? 0 : index === count - 1 ? 1 : 0.5;
  // 장이 화면보다 짧으면(동작 줄이기) 장 안에서 내릴 곳이 없으므로 장의 맨 위입니다.
  return offsetTop + Math.max(0, height - viewport) * ratio;
}
