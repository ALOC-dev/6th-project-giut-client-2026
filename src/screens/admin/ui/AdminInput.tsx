import { useState } from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { color, radius, space } from '@/theme';

export type AdminInputProps = Omit<TextInputProps, 'style'> & {
  invalid?: boolean;
  // 여러 줄 입력칸의 최소 높이
  minHeight?: number;
  // 입력칸 안 오른쪽에 버튼을 얹을 때, 글자가 버튼 밑으로 들어가지 않게 비워둘 폭
  rightInset?: number;
};

// 관리자 폼 입력칸: 누르면 파란 테두리와 옅은 바깥 링, 오류면 빨간 테두리
export function AdminInput({
  invalid = false,
  multiline,
  minHeight = 64,
  rightInset,
  onFocus,
  onBlur,
  ...rest
}: AdminInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      {...rest}
      multiline={multiline}
      placeholderTextColor={color.textFaint}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[
        styles.input,
        multiline ? [styles.multiline, { minHeight }] : styles.single,
        rightInset !== undefined && { paddingRight: rightInset },
        invalid && styles.invalid,
        focused && styles.focused,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    paddingHorizontal: space[3],
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.md,
    fontSize: 14,
    color: color.ink,
    backgroundColor: color.surface,
    outlineWidth: 0,
  },
  single: { height: 42 },
  multiline: { paddingVertical: space[2.5], lineHeight: 21, textAlignVertical: 'top' },
  invalid: { borderColor: color.danger },
  focused: { borderColor: color.brand, boxShadow: '0 0 0 4px rgba(47,91,255,0.12)' },
});
