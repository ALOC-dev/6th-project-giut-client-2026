import { createElement, useState } from 'react';

import { color, radius } from '@/theme';

// 브라우저 기본 날짜·시간 입력칸. 값은 'YYYY-MM-DDTHH:mm'
// (관리자 화면은 웹에서만 그려져요)
export function AdminDateTimeInput({
  label,
  value,
  onChange,
  invalid = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}) {
  const [focused, setFocused] = useState(false);

  return createElement('input', {
    type: 'datetime-local',
    'aria-label': label,
    value,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
    style: {
      width: '100%',
      height: 42,
      boxSizing: 'border-box',
      padding: '0 12px',
      borderRadius: radius.md,
      border: `1px solid ${focused ? color.brand : invalid ? color.danger : color.line}`,
      boxShadow: focused ? '0 0 0 4px rgba(47,91,255,0.12)' : 'none',
      outline: 'none',
      background: color.surface,
      color: color.ink,
      fontSize: 14,
      fontFamily: 'inherit',
    },
  });
}
