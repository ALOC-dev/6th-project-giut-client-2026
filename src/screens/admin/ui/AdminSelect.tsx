import { createElement, useState } from 'react';

import { color, radius } from '@/theme';

export type AdminSelectOption<T extends string> = { value: T; label: string };

type AdminSelectProps<T extends string> = {
  label: string;
  value: T | '';
  options: AdminSelectOption<T>[];
  onChange: (value: T | '') => void;
  // null이면 빈 선택지를 두지 않아요 (꼭 하나를 골라야 할 때)
  placeholder?: string | null;
  width?: number | `${number}%`;
  height?: number;
  invalid?: boolean;
};

// 관리자 웹 전용 선택 상자. 브라우저 기본 select를 그대로 써서 키보드·스크린리더가 자연스럽게 동작해요
// (관리자 화면은 웹에서만 그려져요)
export function AdminSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  placeholder = '전체',
  width = 148,
  height = 40,
  invalid = false,
}: AdminSelectProps<T>) {
  const [focused, setFocused] = useState(false);

  return createElement(
    'select',
    {
      'aria-label': label,
      value,
      onChange: (event: { target: { value: string } }) => onChange(event.target.value as T | ''),
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
      style: {
        width,
        height,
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
        cursor: 'pointer',
      },
    },
    placeholder === null ? null : createElement('option', { value: '' }, placeholder),
    ...options.map((option) =>
      createElement('option', { key: option.value, value: option.value }, option.label),
    ),
  );
}
