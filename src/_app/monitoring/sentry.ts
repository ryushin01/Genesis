// Sentry(오류 수집 서비스)에서 실제로 쓰는 것만 내보내는 파일. 이 파일은 import()로 나중에 따로 받습니다.
// import * as Sentry from '@sentry/browser'처럼 통째로 가져오면 리플레이·피드백 같은 안 쓰는 기능까지 번들에 들어갑니다.
// Sentry.init은 기본 기능(통합) 전부를 코드에 끌어오므로, 공식 문서의 "트리 셰이킹" 방법대로 BrowserClient를 직접 만들고
// 쓰는 통합만 이름으로 가져옵니다. 끄는 것(방문 기록 BrowserSession, 브레드크럼 Breadcrumbs, 콘솔 Console)은 번들에서 빠집니다.
import {
  BrowserClient,
  browserApiErrorsIntegration,
  cultureContextIntegration,
  dedupeIntegration,
  defaultStackParser,
  eventFiltersIntegration,
  functionToStringIntegration,
  getCurrentScope,
  globalHandlersIntegration,
  httpContextIntegration,
  linkedErrorsIntegration,
  makeFetchTransport,
  type BrowserOptions,
} from '@sentry/browser';

export { captureException, captureMessage, withScope } from '@sentry/browser';

/** init에 넘기는 설정. 통합·전송·스택 해석기는 이 파일이 정하므로 받지 않습니다. */
export type InitOptions = Omit<BrowserOptions, 'integrations' | 'defaultIntegrations' | 'transport' | 'stackParser'>;

/** Sentry를 켭니다. Sentry.init과 같은 일을 하되, 아래 목록의 통합만 씁니다. */
export function init(options: InitOptions) {
  const client = new BrowserClient({
    ...options,
    transport: makeFetchTransport,
    stackParser: defaultStackParser,
    // Sentry.init의 기본 목록에서 BrowserSession·Breadcrumbs·Console(과 AI 대화 ID용 ConversationId)을 뺀 것입니다.
    integrations: [
      eventFiltersIntegration(),
      functionToStringIntegration(),
      browserApiErrorsIntegration(),
      globalHandlersIntegration(),
      linkedErrorsIntegration(),
      dedupeIntegration(),
      httpContextIntegration(),
      cultureContextIntegration(),
    ],
  });
  // 클라이언트를 현재 범위에 먼저 붙인 뒤 초기화해야 captureException 등이 이 클라이언트로 보냅니다(공식 문서 순서).
  getCurrentScope().setClient(client);
  client.init();
}
