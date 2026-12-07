// 화면에는 보이지 않고 화면 낭독기(스크린 리더)에만 읽히는 글.
// 예: 글자를 한 자씩 흩어 놓은 장식 제목 옆에 "프로젝트 제로"라고 읽을 이름을 따로 둘 때, 로딩 상태를 소리로만 알릴 때.
// display: none이나 visibility: hidden은 낭독기에서도 사라지므로 쓰지 않고, 1px 상자로 줄여 잘라 내는 방법을 씁니다.
import * as stylex from '@stylexjs/stylex';
// ComponentProps<"span">: <span>이 받을 수 있는 모든 속성의 타입. React 19부터는 ref도 일반 속성이라 여기에 들어 있습니다.
import type { ComponentProps } from 'react';

const styles = stylex.create({
  root: {
    // 문서 흐름에서 빼서 자리를 차지하지 않게 하고
    position: 'absolute',
    // 1×1px 상자로 줄인 뒤
    width: '1px',
    height: '1px',
    // 상자 밖으로 넘치는 내용을 숨기고
    overflow: 'hidden',
    // 상자 자체도 가운데로 50%씩 잘라 아무것도 그리지 않습니다.
    clipPath: 'inset(50%)',
    // 줄이 바뀌면 낭독기가 단어를 끊어 읽을 수 있어 한 줄로 둡니다.
    whiteSpace: 'nowrap',
  },
});

/**
 * 보조기기에만 읽히는 글(제목의 읽는 이름, 상태 알림 등).
 * Omit<타입, "a" | "b">는 타입에서 a, b를 뺀 타입입니다. 겉모양을 바꿀 수 없게 className·style은 받지 않습니다.
 */
export function VisuallyHidden(props: Omit<ComponentProps<'span'>, 'className' | 'style'>) {
  // {...props}로 받은 속성(role, id, children 등)을 그대로 넘기고, 스타일은 뒤에 펼쳐 덮어쓸 수 없게 합니다.
  return <span {...props} {...stylex.props(styles.root)} />;
}
