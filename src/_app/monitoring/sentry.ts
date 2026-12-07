// Sentry(오류 수집 서비스)에서 실제로 쓰는 함수 네 개만 다시 내보내는 파일.
// import * as Sentry from '@sentry/browser'처럼 통째로 가져오면 리플레이·피드백 같은 안 쓰는 기능까지 번들에 들어갑니다.
// 쓰는 것만 이름으로 내보내면 번들러가 나머지를 떨어냅니다(트리 셰이킹). 이 파일은 import()로 나중에 따로 받습니다.
export { captureException, captureMessage, init, withScope } from '@sentry/browser';
