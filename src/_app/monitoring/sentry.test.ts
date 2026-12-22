// 실제 @sentry/browser로 init을 불러, 쓰는 통합만 켜지고 끄기로 한 통합(콘솔·세션·브레드크럼)은 없는지 확인합니다.
// 전송은 하지 않습니다(DSN은 가짜이고, 이벤트를 만들지 않음).
import { getClient } from '@sentry/browser';
import { expect, it } from 'vitest';

import { init } from './sentry';

it('콘솔·세션·브레드크럼 연동은 끄고 처리하지 않은 오류 수집은 켠다', () => {
  init({ dsn: 'https://key@o1.ingest.sentry.io/1' });
  const client = getClient();

  expect(client).toBeDefined();
  // 처리하지 않은 오류(window.onerror·unhandledrejection)를 모으는 통합은 켜져 있어야 합니다.
  expect(client?.getIntegrationByName('GlobalHandlers')).toBeDefined();
  expect(client?.getIntegrationByName('LinkedErrors')).toBeDefined();
  for (const name of ['Console', 'BrowserSession', 'Breadcrumbs']) {
    expect(client?.getIntegrationByName(name)).toBeUndefined();
  }
});
