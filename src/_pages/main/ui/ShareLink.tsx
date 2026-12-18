// 메인 맺음 구역의 '링크 공유' 단추(#110, 디자인 A안).
//
// 기기 공유(Web Share API)가 있으면 공유 창을 열고, 없으면 주소를 클립보드에 복사해 상태 칸으로 알립니다.
// 복사도 실패하면 주소를 읽기 전용 칸으로 보여 줘 사용자가 직접 복사하게 합니다.
// 클릭 때 브라우저 기능을 써야 해서 클라이언트 컴포넌트입니다. MainPage(서버 컴포넌트)에서 이 작은 조각만 브라우저로 갑니다.
// 서버 HTML과 첫 그림이 같아야 하므로 지원 여부로 단추를 숨기지 않고, 누를 때 확인합니다.
'use client';

import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { SITE_NAME, SITE_URL } from '@/shared/config';
import { colors, fonts, fontSizes, space } from '@/shared/ui/tokens.stylex';

// location.href를 쓰면 쿼리·해시·미리보기 주소가 섞이므로, 정해 둔 대표 주소만 보냅니다(기획서 #110).
const SHARE_URL = `${SITE_URL}/main`;

type Status = 'idle' | 'busy' | 'copied' | 'failed';

// 상태마다 상태 칸에 보일 글. idle은 빈 칸(기기 공유 성공·취소 때도 기기 창이 결과를 보여 주므로 비움).
const MESSAGES: Record<Status, string> = {
  idle: '',
  busy: '처리 중…',
  copied: '링크를 복사했어요',
  failed: '복사하지 못했어요. 아래 주소를 직접 복사해 주세요.',
};

const styles = stylex.create({
  /*
   * 옆 'Return to Intro' 링크와 같은 부품 언어: JetBrains Mono 본문 크기, 흑백 1px 괘선, 둥근 모서리·그림자 없음.
   * 마우스를 올리면 흑백이 뒤집힙니다. 전환 애니메이션을 두지 않아 동작 줄이기 설정에서도 그대로입니다.
   */
  button: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    // 누르기 쉬운 크기(44px, space.tap). 옆 링크와 같은 높이입니다.
    minHeight: space.tap,
    padding: '0 20px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colors.foreground,
    borderRadius: 0,
    backgroundColor: { default: colors.background, ':hover': colors.foreground },
    color: { default: colors.foreground, ':hover': colors.background },
    fontFamily: fonts.mono,
    fontSize: fontSizes.body,
    cursor: 'pointer',
    // 키보드로 왔을 때만 외곽선(링크와 같은 3px, offset 3px). outline: none 단독은 쓰지 않습니다.
    outline: { default: null, ':focus-visible': `${space.focusRing} solid ${colors.foreground}` },
    outlineOffset: { default: null, ':focus-visible': '3px' },
  },
  // 처리 중: 흐린 글자·괘선(#595959, 흰 바탕에서 7:1). 위 hover 반전을 통째로 덮어 잠긴 동안은 뒤집히지 않게 합니다.
  busy: {
    borderColor: colors.muted,
    backgroundColor: colors.background,
    color: colors.muted,
    cursor: 'progress',
  },
  icon: {
    flexShrink: 0,
  },
  // 상태 칸은 단추 줄 아래 한 줄을 통째로 씁니다(부모 flex-wrap에서 100% 폭).
  status: {
    flexBasis: '100%',
    margin: 0,
    fontFamily: fonts.mono,
    fontSize: fontSizes.label,
  },
  // 복사 실패 때 보이는 주소 칸. 레이블은 칸 위 왼쪽에 작게 둡니다.
  fallback: {
    display: 'grid',
    gap: '6px',
    width: 'min(100%, 320px)',
    textAlign: 'left',
  },
  fallbackLabel: {
    fontFamily: fonts.mono,
    fontSize: fontSizes.caption,
    color: colors.muted,
  },
  fallbackField: {
    minHeight: space.tap,
    padding: '0 12px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colors.foreground,
    borderRadius: 0,
    backgroundColor: colors.background,
    color: colors.foreground,
    fontFamily: fonts.mono,
    fontSize: fontSizes.label,
    outline: { default: null, ':focus-visible': `${space.focusRing} solid ${colors.foreground}` },
    outlineOffset: { default: null, ':focus-visible': '3px' },
  },
});

/** 사용자가 기기 공유 창을 닫은 경우(실패가 아님). DOMException이 Error를 상속하지 않는 환경도 있어 이름으로 봅니다. */
function isAbort(error: unknown) {
  return typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError';
}

/** 주소를 클립보드에 씁니다. 클립보드 기능이 없는 브라우저(http 주소 등)면 실패로 봅니다. */
async function copyUrl() {
  if (!('clipboard' in navigator) || !navigator.clipboard) throw new Error('clipboard unavailable');
  await navigator.clipboard.writeText(SHARE_URL);
}

/** '링크 공유' 단추와 결과를 알리는 상태 칸. 부모의 flex 줄 안에 놓이도록 조각(Fragment)으로 돌려줍니다. */
export function ShareLink() {
  const [status, setStatus] = useState<Status>('idle');
  const busy = status === 'busy';

  const share = async () => {
    // 처리 중에는 단추가 aria-disabled라 눌려도 무시합니다(disabled를 쓰면 초점이 단추에서 빠짐).
    if (busy) return;
    setStatus('busy');
    if ('share' in navigator && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: SITE_NAME, url: SHARE_URL });
        setStatus('idle');
        return;
      } catch (error) {
        // 취소는 조용히 끝냅니다. 그 밖의 공유 오류는 복사로 넘어갑니다.
        if (isAbort(error)) {
          setStatus('idle');
          return;
        }
      }
    }
    try {
      await copyUrl();
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  };

  return (
    <>
      <button type="button" aria-disabled={busy || undefined} {...stylex.props(styles.button, busy && styles.busy)} onClick={share}>
        {/* 공유(상자에서 위로 나가는 화살표) 선화. 이름은 글자가 전하므로 꾸밈으로 숨깁니다. */}
        <svg
          {...stylex.props(styles.icon)}
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M8 10.5V2M4.5 5.5 8 2l3.5 3.5M2.5 9v4.5h11V9" />
        </svg>
        링크 공유
      </button>
      {/* 처음부터 있는 상태 칸의 글만 바꿔 낭독기가 결과를 읽게 합니다. */}
      <p role="status" {...stylex.props(styles.status)}>
        {MESSAGES[status]}
      </p>
      {status === 'failed' ? (
        <label {...stylex.props(styles.fallback)}>
          <span {...stylex.props(styles.fallbackLabel)}>공유할 주소</span>
          {/* 읽기 전용이라 고칠 수는 없고, 초점이 오면 전체를 선택해 바로 복사할 수 있게 합니다. */}
          <input type="text" readOnly value={SHARE_URL} {...stylex.props(styles.fallbackField)} onFocus={(e) => e.currentTarget.select()} />
        </label>
      ) : null}
    </>
  );
}
