// 오류 화면 둘(ErrorPage, GlobalError)이 함께 쓰는 커스텀 훅.
// 커스텀 훅은 use로 시작하는 보통 함수이고, 안에서 다른 훅을 쓸 수 있습니다. 같은 이펙트를 두 파일에 복사하지 않으려고 뽑았습니다.
import { useEffect } from 'react';
import { reportError } from '../monitoring';

/** 받은 오류를 한 번 보고합니다(DSN이 있을 때 Sentry로). 오류가 바뀌면 다시 보고합니다. */
export function useReportError(error: unknown) {
  // 렌더링 중에는 바깥에 영향을 주는 일(네트워크 전송)을 하지 않는 것이 React의 규칙이라, 그린 뒤 실행되는 이펙트에서 보냅니다.
  useEffect(() => {
    reportError(error);
  }, [error]);
}
