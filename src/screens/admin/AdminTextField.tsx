import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

export type AdminTextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
};

// 관리자 웹 입력칸: 누르면 파란 테두리와 옅은 바깥 링이 생겨요
export function AdminTextField({ label, onFocus, onBlur, ...rest }: AdminTextFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      <Text variant="caption" color="textBody" style={styles.label}>
        {label}
      </Text>
      <TextInput
        {...rest}
        accessibilityLabel={label}
        placeholderTextColor={color.textFaint}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.input, focused && styles.inputFocused]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space[1.5] },
  label: { fontWeight: '700' },
  input: {
    height: 48,
    paddingHorizontal: space[3.5],
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.md,
    fontSize: 15,
    color: color.ink,
    backgroundColor: color.surface,
    outlineWidth: 0,
  },
  inputFocused: {
    borderColor: color.brand,
    boxShadow: '0 0 0 4px rgba(47,91,255,0.12)',
  },
});
