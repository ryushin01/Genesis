// 한글 글꼴의 "나머지 조각"을 뒤늦게 붙이는 컴포넌트.
//
// 화면에 실제로 쓰는 한글만 담은 작은 글꼴 파일은 첫 화면 CSS와 함께 받습니다(globals.css).
// 그 파일에 없는 한글(나중에 더하는 문장 등)을 위해 글자 묶음별 조각 CSS(public/fonts/genesis-serif-rest.css)가 따로 있는데,
// 첫 화면을 그리는 데는 필요 없으므로 페이지를 다 받고 브라우저가 한가할 때 붙입니다.
// 조각 파일 자체는 그 글자가 화면에 나올 때만 브라우저가 받습니다(unicode-range).
'use client';

// useEffect: 화면을 그린 "뒤에" 브라우저에서만 실행할 일을 적는 훅. <link>를 만드는 일처럼 DOM을 직접 만질 때 씁니다.
import { useEffect } from 'react';

// 페이지를 다 받은 뒤(load) 기다리는 시간과, 한가해지기를 기다리는 최대 시간(ms). 첫 화면 그리기와 겹치지 않게 합니다.
const DELAY_MS = 1000;
const IDLE_TIMEOUT_MS = 2000;

/**
 * 화면에는 아무것도 그리지 않고(null), 글꼴 조각 CSS를 붙이는 일만 합니다.
 * @param href 붙일 CSS 주소
 */
export function RestFonts({ href }: { href: string }) {
  useEffect(() => {
    // 정리(cleanup)할 때 취소할 수 있도록 타이머·예약 번호·만든 요소를 기억해 둡니다.
    let timer: ReturnType<typeof setTimeout> | undefined;
    let idle: number | undefined;
    let link: HTMLLinkElement | undefined;
    // <link rel="stylesheet">를 만들어 <head>에 붙입니다.
    const attach = () => {
      link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      // media="print"로 걸면 브라우저가 "화면에는 안 쓰는 CSS"로 보고 가장 낮은 우선순위로, 화면 그리기를 막지 않고 받습니다.
      // 다 받으면(onload) media를 all로 바꿔 화면에 적용합니다. 널리 쓰이는 "CSS 늦게 받기" 기법입니다.
      link.media = 'print';
      link.onload = () => {
        if (link) link.media = 'all';
      };
      document.head.append(link);
    };
    // 1초 기다린 뒤, 브라우저가 한가할 때(requestIdleCallback) 붙입니다. 이 함수가 없는 브라우저(Safari)는 바로 붙입니다.
    const schedule = () => {
      timer = setTimeout(() => {
        if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(attach, { timeout: IDLE_TIMEOUT_MS });
        else attach();
      }, DELAY_MS);
    };
    // 이미 페이지를 다 받았으면 바로 예약하고, 아니면 load 이벤트를 한 번만({ once: true }) 기다립니다.
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    // 정리 함수: 컴포넌트가 사라지거나 href가 바뀌면 React가 부릅니다. 예약한 것을 모두 취소하고 붙인 <link>를 뗍니다.
    // 정리를 빼먹으면 개발 모드(Strict Mode가 이펙트를 두 번 실행)에서 <link>가 두 개 붙습니다.
    return () => {
      clearTimeout(timer);
      window.removeEventListener('load', schedule);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      link?.remove();
    };
    // 의존성 배열: href가 바뀔 때만 이펙트를 다시 실행합니다.
  }, [href]);
  return null;
}
