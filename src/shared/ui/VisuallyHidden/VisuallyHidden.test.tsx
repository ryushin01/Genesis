// VisuallyHidden의 컴포넌트 테스트: 글이 보조기기에 남는지, 넘긴 속성(role 등)이 그대로 붙는지.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VisuallyHidden } from './VisuallyHidden';

describe('VisuallyHidden', () => {
  it('글은 보조기기에 남기고 역할 같은 속성도 그대로 넘긴다', () => {
    render(<VisuallyHidden role="status">불사조를 깨우는 중</VisuallyHidden>);
    expect(screen.getByRole('status')).toHaveTextContent('불사조를 깨우는 중');
  });
});
