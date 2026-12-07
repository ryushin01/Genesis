import { useEffect } from 'react';
import { reportError } from '../monitoring';

/** 오류 화면이 받은 오류를 한 번 보고합니다(DSN이 있을 때 Sentry로). 오류가 바뀌면 다시 보고합니다. */
export function useReportError(error: unknown) {
  useEffect(() => {
    reportError(error);
  }, [error]);
}
