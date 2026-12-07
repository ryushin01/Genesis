// "동작 줄이기" 설정을 읽는 훅.
// 운영체제 접근성 설정에서 애니메이션을 줄이도록 켠 사용자에게는 움직이는 3D 장면 대신 정지 화면을 보여 줍니다(멀미·주의 분산 방지).
//
// 'use client': 이 파일은 브라우저에서 실행되는 코드(클라이언트 컴포넌트용)라는 표시입니다. window는 브라우저에만 있습니다.
'use client';

// useSyncExternalStore: React 바깥에 있는 값(여기서는 브라우저의 미디어 쿼리)을 구독해, 값이 바뀌면 컴포넌트를 다시 그리게 하는 훅입니다.
import { useSyncExternalStore } from 'react';

// CSS의 @media (prefers-reduced-motion: reduce)와 같은 질의입니다.
const QUERY = '(prefers-reduced-motion: reduce)';

/**
 * 구독 함수. React가 "값이 바뀌면 이 함수를 불러 줘" 하고 onChange를 건넵니다.
 * 돌려주는 함수는 구독을 끊는 함수이고, 컴포넌트가 사라질 때 React가 부릅니다.
 */
function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

/**
 * 사용자의 동작 줄이기 설정을 돌려줍니다.
 * - true: 켜짐(장면을 띄우지 않음)  - false: 꺼짐(장면을 띄움)
 * - null: 아직 모름. 서버에서 HTML을 만들 때와 브라우저의 첫 렌더에서는 설정을 알 수 없습니다.
 *   이때 true/false로 넘겨짚으면 서버가 만든 HTML과 브라우저가 그린 화면이 달라져 하이드레이션 오류가 납니다.
 */
export function useReducedMotion(): boolean | null {
  return useSyncExternalStore<boolean | null>(
    // ① 구독하는 법
    subscribe,
    // ② 브라우저에서 지금 값을 읽는 법
    () => window.matchMedia(QUERY).matches,
    // ③ 서버(와 하이드레이션 중)에서 쓸 값
    () => null,
  );
}
