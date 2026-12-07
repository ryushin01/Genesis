// 화면을 그리다 오류가 났을 때의 화면(src/app/error.tsx가 다시 내보냄).
// Next의 오류 경계가 error(무슨 오류인지)와 retry(다시 그려 보는 함수)를 넘겨 줍니다.
'use client';

import { NoticeButton, NoticeLink, NoticeScreen } from '@/shared/ui';
import { useReportError } from '../useReportError';

export interface ErrorPageProps {
  // unknown: "무엇이든 올 수 있으니 쓰기 전에 확인하라"는 타입. 던져지는 값이 꼭 Error 객체라는 보장이 없어서 any 대신 씁니다.
  error: unknown;
  /** 화면을 다시 받아 그립니다(Next 16 오류 경계의 retry). */
  retry: () => void;
}

/** 오류 화면. 오류는 Sentry로 보내고(DSN이 있을 때) 사용자는 다시 시도하거나 메인으로 갈 수 있습니다. */
export function ErrorPage({ error, retry }: ErrorPageProps) {
  // 오류 보고는 두 오류 화면이 함께 쓰는 훅에 맡깁니다.
  useReportError(error);

  return (
    <NoticeScreen
      label="Error"
      title="화면을 그리지 못했습니다"
      description="잠시 뒤 다시 시도해 주세요. 문제가 계속되면 메인 화면에서 다시 들어와 주세요."
    >
      <NoticeButton onClick={retry}>다시 시도</NoticeButton>
      {/* 일반 링크(<a>)로 페이지를 새로 받습니다. 오류 뒤에는 앱 상태가 깨졌을 수 있어 처음부터 다시 시작하는 편이 안전합니다. */}
      <NoticeLink href="/main">메인으로 가기</NoticeLink>
    </NoticeScreen>
  );
}
