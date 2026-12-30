import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui';
import { color, radius, space, text } from '@/theme';

type TeamNameFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  maxLength: number;
};

// 한 줄 입력 칸. 글자 수는 오른쪽에 보여요 (예: 6/12)
export function TeamNameField({ value, onChangeText, maxLength }: TeamNameFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[S.box, focused && S.boxFocused]}>
      <TextInput
        value={value}
        onChangeText={(next) => onChangeText(next.slice(0, maxLength))}
        maxLength={maxLength}
        placeholder="팀 이름 입력"
        placeholderTextColor={color.textDisabled}
        selectionColor={color.brand}
        returnKeyType="done"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel="팀 이름"
        accessibilityHint={`최대 ${maxLength}자`}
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
    minHeight: 56,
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
  input: {
    ...text.body,
    flex: 1,
    paddingVertical: space[3],
    color: color.ink,
  },
});
