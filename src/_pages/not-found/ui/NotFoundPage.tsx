// 없는 주소로 들어왔을 때의 화면(404). 모양은 공용 안내 화면(NoticeScreen)을 쓰고 여기서는 문구와 갈 곳만 정합니다.
import type { Metadata } from 'next';
import { NoticeLink, NoticeScreen } from '@/shared/ui';

export const metadata: Metadata = {
  // 제목 틀과 합쳐져 탭에 "페이지를 찾을 수 없음 | 프로젝트 제로"로 보입니다.
  title: '페이지를 찾을 수 없음',
};

/** 404 화면. 무엇이 잘못됐는지(주소) 알리고 갈 곳 두 가지를 줍니다. */
export function NotFoundPage() {
  return (
    <NoticeScreen
      label="Not found"
      mark="404"
      title="페이지를 찾을 수 없습니다"
      description="주소가 바뀌었거나 없는 페이지입니다. 아래에서 갈 곳을 고르세요."
    >
      {/* 일부러 next/link 대신 일반 링크(<a>)를 씁니다. 404 화면의 데이터는 모든 페이지에 함께 실리므로, */}
      {/* next/link를 쓰면 그 코드가 모든 페이지의 첫 화면 JS에 더해집니다(번들 예산). */}
      <NoticeLink href="/main">메인으로 가기</NoticeLink>
      <NoticeLink href="/">인트로 보기</NoticeLink>
    </NoticeScreen>
  );
}
