import { createElement, useState } from 'react';

import { color, radius } from '@/theme';

// 브라우저 기본 화살표는 오른쪽 테두리에 바짝 붙어서, 기본 화살표를 숨기고 여유를 둔 화살표를 직접 그려요
const CHEVRON = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='${color.textMuted}' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'><path d='M6 9l6 6 6-6'/></svg>`,
)}")`;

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
  // 거르기용: 빈 선택지(전체)가 아닌 값을 고르면 파란색으로 보여서, 걸러진 상태인 걸 알려줘요
  highlightSelected?: boolean;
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
  highlightSelected = false,
}: AdminSelectProps<T>) {
  const [focused, setFocused] = useState(false);
  const highlighted = highlightSelected && value !== '';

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
        padding: '0 36px 0 14px',
        appearance: 'none',
        WebkitAppearance: 'none',
        backgroundImage: CHEVRON,
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 12px center',
        backgroundSize: '16px 16px',
        backgroundColor: highlighted ? color.brandSoft : color.surface,
        borderRadius: radius.md,
        border: `1px solid ${
          focused || highlighted ? color.brand : invalid ? color.danger : color.line
        }`,
        boxShadow: focused ? '0 0 0 4px rgba(47,91,255,0.12)' : 'none',
        outline: 'none',
        color: highlighted ? color.brandStrong : color.ink,
        fontWeight: highlighted ? 600 : 400,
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
