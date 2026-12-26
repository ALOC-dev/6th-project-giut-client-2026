import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui';
import { color, radius, space, text } from '@/theme';

type CountedTextInputProps = {
  value: string;
  onChangeText: (value: string) => void;
  maxLength: number;
  label: string; // 스크린리더용 이름
  placeholder?: string;
};

// 한 줄 입력 칸. 글자 수는 오른쪽에 보여요 (예: 0/40)
export function CountedTextInput({
  value,
  onChangeText,
  maxLength,
  label,
  placeholder,
}: CountedTextInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[S.box, focused && S.boxFocused]}>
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
        style={S.input}
      />
      <Text
        variant="caption"
        color="textFaint"
        importantForAccessibility="no"
        accessibilityElementsHidden
      >
        {value.length}/{maxLength}
      </Text>
    </View>
  );
}

const S = StyleSheet.create({
  box: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[4],
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    backgroundColor: color.surface,
  },
  boxFocused: {
    borderColor: color.brand,
  },
  // 한 줄 입력 칸에 lineHeight를 주면 iOS에서 글자가 위로 치우쳐서 크기와 굵기만 써요
  input: {
    flex: 1,
    fontSize: text.body.fontSize,
    fontWeight: text.body.fontWeight,
    padding: 0,
    color: color.ink,
  },
});
