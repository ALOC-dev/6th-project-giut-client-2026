import { createElement, useState } from 'react';

import { color, radius } from '@/theme';

export type AdminSelectOption<T extends string> = { value: T; label: string };

type AdminSelectProps<T extends string> = {
  label: string;
  value: T | '';
  options: AdminSelectOption<T>[];
  onChange: (value: T | '') => void;
  placeholder?: string;
  width?: number;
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
        height: 40,
        padding: '0 12px',
        borderRadius: radius.md,
        border: `1px solid ${focused ? color.brand : color.line}`,
        boxShadow: focused ? '0 0 0 4px rgba(47,91,255,0.12)' : 'none',
        outline: 'none',
        background: color.surface,
        color: color.ink,
        fontSize: 14,
        fontFamily: 'inherit',
        cursor: 'pointer',
      },
    },
    createElement('option', { value: '' }, placeholder),
    ...options.map((option) =>
      createElement('option', { key: option.value, value: option.value }, option.label),
    ),
  );
}
