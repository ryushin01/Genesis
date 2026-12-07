// 인트로의 "장" 데이터. 화면에 보이는 문구와 장마다의 스크롤 길이를 한곳에 모았습니다.
// 작가의 소설 자료가 오면 이 파일만 바꾸면 됩니다(컴포넌트·타임라인은 이 배열을 읽어 따라옵니다).
//
// interface: 객체가 어떤 모양이어야 하는지 적은 설계도입니다. 틀린 모양으로 쓰면 빌드 전에 에디터가 알려 줍니다.
export interface Chapter {
  // React 목록의 key로 쓰는 고유한 이름.
  id: string;
  /** 장 문장 위에 크게 얹는 영문 표제(Cormorant Unicase 글꼴). 오른쪽 아래 칩에도 지금 장의 이름으로 보입니다. */
  accent: string;
  // 문장을 줄 단위로 나눈 배열. readonly는 "이 배열을 고치지 않는다"는 약속입니다(push 등을 하면 타입 오류).
  lines: readonly string[];
  /** 이 장을 지나가는 데 필요한 스크롤 길이. 단위는 svh(화면 높이의 1%)라서 260이면 화면 2.6개 분량입니다. */
  length: number;
  /** 글을 화면 아래쪽에 둡니다(밝은 장면을 가리지 않게). 이름 뒤의 ?는 "없어도 되는 속성"이라는 뜻입니다. */
  placement?: 'bottom';
}

/**
 * 이야기의 장 목록(표제와 결말은 컴포넌트에 따로 있습니다).
 * 작가의 작품 요약에서만 뽑은 초안 문구입니다. 작품 내용은 지어내지 않습니다.
 */
export const CHAPTERS: readonly Chapter[] = [
  { id: 'many', accent: 'myths', lines: ['신화는 하나가 아니다.'], length: 260 },
  { id: 'entangle', accent: 'entangled', lines: ['서로 다른 신화들이', '하나의 이야기로 얽힌다.'], length: 280 },
  { id: 'cosmos', accent: 'cosmos', lines: ['그 무대는 지구를 벗어나', '우주적 규모로 확대되고,'], length: 300 },
  { id: 'war', accent: 'war', lines: ['마침내', 'SF 전쟁으로 이어진다.'], length: 340, placement: 'bottom' },
];

// 첫 화면(표제)과 결말 장의 스크롤 길이(svh). 결말은 폭발 → 깃털 → 로고를 천천히 보여 주려고 가장 깁니다.
export const HERO_LENGTH = 200;
export const FINALE_LENGTH = 420;
