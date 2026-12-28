import { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { color, radius, space, text } from '@/theme';

type ActivityTextInputProps = {
  value: string;
  onChangeText: (value: string) => void;
  maxLength: number;
  label: string; // 스크린리더용 이름
  placeholder: string;
};

// 한 줄 입력 칸. 포트폴리오 입력 칸과 같은 모양이고, 시안대로 글자 수는 보여주지 않아요
export function ActivityTextInput({
  value,
  onChangeText,
  maxLength,
  label,
  placeholder,
}: ActivityTextInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      maxLength={maxLength}
      placeholder={placeholder}
      placeholderTextColor={color.textDisabled}
      selectionColor={color.brand}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityLabel={label}
      accessibilityHint={`최대 ${maxLength}자`}
      returnKeyType="done"
      style={[S.input, focused && S.inputFocused]}
    />
  );
}

const S = StyleSheet.create({
  // 한 줄 입력 칸에 lineHeight를 주면 iOS에서 글자가 위로 치우쳐서 크기와 굵기만 써요
  input: {
    height: 52,
    paddingHorizontal: space[4],
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    backgroundColor: color.surface,
    fontSize: text.body.fontSize,
    fontWeight: text.body.fontWeight,
    color: color.ink,
  },
  inputFocused: {
    borderColor: color.brand,
  },
});
