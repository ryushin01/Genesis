/*
 * 브라우저의 오류·성능 모니터링.
 *
 * 원칙 두 가지
 * 1. 첫 화면을 무겁게 하지 않는다: Sentry(약 30 kB)와 web-vitals는 import()로 나중에 따로 받습니다.
 * 2. 오류 내용만 보낸다: 사용자 정보·쿠키·주소의 쿼리·방문 기록은 모으지 않습니다.
 *
 * NEXT_PUBLIC_SENTRY_DSN(수집 주소)이 없으면 Sentry 코드를 아예 받지 않습니다.
 */
import type { Metric } from 'web-vitals';

// typeof import("./sentry"): 그 모듈이 내보내는 것들의 타입. 코드는 가져오지 않고 타입만 씁니다(번들에 들어가지 않음).
type SentryModule = typeof import('./sentry');

// NEXT_PUBLIC_으로 시작하는 환경 변수는 빌드할 때 그 값(없으면 undefined)으로 글자 그대로 바뀌어 브라우저 코드에 들어갑니다.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

/** Sentry를 받기 전에 모아 둘 오류의 최대 개수. 같은 오류가 끝없이 반복돼도 메모리를 계속 쓰지 않게 합니다. */
const MAX_EARLY_ERRORS = 20;

/** 끄는 Sentry 기능: 방문 기록(세션), 이동·클릭 기록(브레드크럼), 콘솔 기록. Set은 "들어 있는지"를 빠르게 확인하는 자료 구조입니다. */
const OFF_INTEGRATIONS = new Set(['BrowserSession', 'Breadcrumbs', 'Console']);

// Sentry 모듈을 받는 중인 Promise. 한 번만 받고 여러 곳(reportMetric, reportError)이 함께 기다려 씁니다. 못 받으면 undefined로 끝납니다.
let sentry: Promise<SentryModule | undefined> | undefined;

/**
 * 모니터링을 켭니다. instrumentation-client.ts가 화면을 그리기 전에 한 번 부릅니다.
 * - DSN이 있으면: 처리하지 못한 오류와 "나쁨(poor)" 등급의 Web Vitals를 Sentry로 보냅니다.
 * - DSN이 없으면: Sentry를 받지 않고, 개발 모드에서만 Web Vitals를 콘솔에 찍습니다.
 */
export function initMonitoring() {
  // 서버에서 빌드할 때도 이 파일이 실행될 수 있으므로, 브라우저가 아니면(window가 없으면) 아무것도 하지 않습니다.
  if (typeof window === 'undefined') return;

  if (dsn) {
    // Sentry를 받는 동안(첫 화면 그리기 등)에 난 오류를 버리지 않도록 임시로 모아 두는 배열.
    const early: { error: unknown; type: string }[] = [];
    const keep = (error: unknown, type: string) => {
      if (early.length < MAX_EARLY_ERRORS) early.push({ error, type });
    };
    // ?? (널 병합): 왼쪽이 null·undefined일 때만 오른쪽을 씁니다. 오류 객체가 없으면 메시지라도 남깁니다.
    const onError = (event: ErrorEvent) => keep(event.error ?? event.message, 'onerror');
    // 잡지 않은 Promise 거부(await 하다 실패했는데 catch가 없는 경우)도 모읍니다.
    const onRejection = (event: PromiseRejectionEvent) => keep(event.reason, 'onunhandledrejection');
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    // Sentry가 준비되면 직접 모으는 일은 그만둡니다(그 뒤로는 Sentry가 스스로 듣습니다).
    const stopBuffering = () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };

    // ① 첫 화면을 다 그릴 때까지 기다리고 → ② Sentry 코드를 받고 → ③ 설정합니다.
    sentry = afterFirstPaint()
      .then(() => import('./sentry'))
      .then((Sentry) => {
        Sentry.init({
          dsn,
          environment: process.env.NODE_ENV,
          release: process.env.NEXT_PUBLIC_RELEASE,
          // 오류 내용만 남깁니다. 사용자 정보·쿠키·헤더·요청 본문·쿼리 문자열·변수 값은 모으지 않습니다.
          dataCollection: {
            userInfo: false,
            cookies: false,
            httpHeaders: false,
            httpBodies: [],
            urlQueryParams: false,
            stackFrameVariables: false,
          },
          // 기본 기능 목록에서 끄기로 한 것만 걸러 냅니다. ({ name })은 객체에서 name만 꺼내는 구조 분해입니다.
          integrations: (defaults) => defaults.filter(({ name }) => !OFF_INTEGRATIONS.has(name)),
          // beforeSend: 보내기 직전에 마지막으로 내용을 다듬는 곳.
          // 감싼 콜백이 던진 오류에는 그 콜백의 인수(입력 이벤트 등)가 extra.arguments로 붙는데, 오류 내용이 아니므로 지웁니다.
          beforeSend(event) {
            if (event.extra) {
              delete event.extra.arguments;
              // Error가 아닌 일반 객체로 거부된 Promise는 그 객체의 필드 값(이메일·토큰일 수도 있음)이 여기에 담기므로 지웁니다.
              delete event.extra.__serialized__;
            }
            // 주소의 # 뒤(로그인 토큰 등이 올 수 있는 자리)는 보내지 않습니다. ?.는 앞이 없으면 멈추는 옵셔널 체이닝입니다.
            if (event.request?.url) event.request.url = event.request.url.split('#')[0];
            return event;
          },
        });
        stopBuffering();
        // 모아 둔 오류를 꺼내 보냅니다. splice(0)은 배열을 비우면서 들어 있던 것을 돌려줍니다.
        for (const { error, type } of early.splice(0)) captureUnhandled(Sentry, error, type);
        return Sentry;
      })
      // Sentry를 받지 못해도(광고 차단, 오프라인) 앱은 그대로 돕니다. 모으던 것만 멈춥니다.
      .catch(() => {
        stopBuffering();
        return undefined;
      });
  }

  // 보낼 곳(DSN)도 찍을 곳(개발 콘솔)도 없으면 지표를 재지 않습니다.
  if (!dsn && process.env.NODE_ENV !== 'development') return;

  // void: "이 Promise의 결과를 기다리지 않는다"는 것을 분명히 하는 표시입니다(린트 경고 방지).
  void import('web-vitals')
    .then(({ onCLS, onINP, onLCP, onFCP, onTTFB }) => {
      // CLS(화면 밀림), INP(입력 반응), LCP(큰 콘텐츠가 뜬 때), FCP(첫 그리기), TTFB(첫 응답) 다섯 지표를 같은 함수로 받습니다.
      for (const subscribe of [onCLS, onINP, onLCP, onFCP, onTTFB]) subscribe(reportMetric);
    })
    // 지표를 받지 못해도 앱은 그대로 돕니다.
    .catch(() => undefined);
}

/** Web Vitals 지표 하나를 받아 처리합니다. 개발 모드에서는 콘솔에 찍고, 등급이 "나쁨"이면 Sentry에 경고로 남깁니다. */
export function reportMetric(metric: Metric) {
  if (process.env.NODE_ENV === 'development') {
    console.debug(`[web-vitals] ${metric.name} ${metric.value.toFixed(1)} (${metric.rating})`);
  }
  if (!sentry || metric.rating !== 'poor') return;
  // CLS·INP는 다른 화면으로 옮긴 뒤에 알려질 수 있어, 지금 주소가 아니라 지표가 속한 화면의 주소를 씁니다.
  const path = metric.navigationURL ? new URL(metric.navigationURL, location.origin).pathname : location.pathname;
  void sentry.then((Sentry) =>
    Sentry?.captureMessage(`Web Vitals 나쁨: ${metric.name}`, {
      level: 'warning',
      tags: { metric: metric.name, rating: metric.rating, path },
      extra: { value: metric.value, id: metric.id, navigationType: metric.navigationType },
    }),
  );
}

/** 오류 경계(error.tsx)가 잡은 오류를 Sentry로 보냅니다. DSN이 없으면 아무것도 하지 않습니다. */
export function reportError(error: unknown) {
  if (!sentry) return;
  void sentry.then((Sentry) => Sentry?.captureException(error));
}

/**
 * 모아 둔 오류를 "처리되지 않은 오류"로 표시해 보냅니다.
 * captureException은 기본으로 "처리된 오류(handled: true)"로 표시하므로, 보내기 전에 이벤트를 고쳐 실제와 맞춥니다.
 * withScope는 이 한 번의 전송에만 적용되는 임시 설정 범위를 만듭니다.
 */
function captureUnhandled(Sentry: SentryModule, error: unknown, type: string) {
  Sentry.withScope((scope) => {
    scope.addEventProcessor((event) => {
      for (const value of event.exception?.values ?? []) value.mechanism = { type, handled: false };
      return event;
    });
    Sentry.captureException(error);
  });
}

/**
 * 페이지를 다 받은 뒤(load) 브라우저가 한가할 때 끝나는 Promise.
 * 첫 화면을 그리는 동안 Sentry를 받느라 통신 대역폭을 나눠 쓰지 않게 합니다. 기다리는 동안 난 오류는 위의 버퍼가 모읍니다.
 */
function afterFirstPaint(): Promise<void> {
  return new Promise((resolve) => {
    // requestIdleCallback이 없는 브라우저(Safari 등)는 바로 다음 차례에 풉니다. 한가해지지 않아도 3초가 지나면 풉니다.
    const idle = () =>
      'requestIdleCallback' in window ? window.requestIdleCallback(() => resolve(), { timeout: 3000 }) : setTimeout(resolve, 0);
    if (document.readyState === 'complete') idle();
    else {
      // 끝나지 않는 요청(멈춘 이미지 등)이 load를 계속 붙잡아도 10초가 지나면 바로 받기 시작합니다.
      // load가 먼저 오면 이 기한을 거두고(clearTimeout) 한가할 때를 기다립니다. 10_000의 밑줄은 읽기 쉽게 자릿수를 나눈 것입니다.
      const deadline = setTimeout(resolve, 10_000);
      const onLoad = () => {
        clearTimeout(deadline);
        idle();
      };
      window.addEventListener('load', onLoad, { once: true });
    }
  });
}
