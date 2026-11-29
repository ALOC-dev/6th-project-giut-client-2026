import { UserIcon } from 'phosphor-react-native';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui';
import { color, radius, space, text } from '@/theme';

export const MAX_NAME_LENGTH = 10;

type StepNameProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
};

// 1단계: 이름. 입력하면 글자와 밑줄이 파란색이 돼요 (팀 만들기의 팀 이름 입력과 같은 방식)
export function StepName({ value, onChange, onSubmit }: StepNameProps) {
  const filled = value.length > 0;

  return (
    // 입력칸 밖의 빈 곳을 누르면 키보드가 내려가요. 스크린리더에는 버튼으로 읽히지 않게 해요
    <Pressable style={S.center} onPress={Keyboard.dismiss} accessible={false}>
      <View style={S.iconBox}>
        <UserIcon size={24} color={color.brand} weight="fill" />
      </View>
      <Text variant="label" color="textBody">
        내 이름은
      </Text>

      <TextInput
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        maxLength={MAX_NAME_LENGTH}
        placeholder="이름 입력"
        placeholderTextColor={color.textDisabled}
        selectionColor={color.brand}
        returnKeyType="next"
        autoComplete="name"
        textContentType="name"
        textAlignVertical="center"
        accessibilityLabel="이름"
        accessibilityHint={`최대 ${MAX_NAME_LENGTH}자`}
        style={[S.input, { color: filled ? color.brand : color.ink }]}
      />
      <View style={[S.line, { backgroundColor: filled ? color.brand : color.line }]} />

      <Text
        variant="caption"
        color="textFaint"
        importantForAccessibility="no"
        accessibilityElementsHidden
      >
        {value.length}/{MAX_NAME_LENGTH}
      </Text>
    </Pressable>
  );
}

const ICON_BOX_SIZE = 48;
const INPUT_HEIGHT = 64;

const S = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    paddingHorizontal: space[5],
    // 가운데보다 살짝 위에 보이게
    paddingBottom: space[8] * 2,
  },
  iconBox: {
    width: ICON_BOX_SIZE,
    height: ICON_BOX_SIZE,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: color.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[1.5],
  },
  input: {
    ...text.displayNumber,
    alignSelf: 'stretch',
    height: INPUT_HEIGHT,
    padding: 0,
    textAlign: 'center',
    includeFontPadding: false,
    fontSize: 34,
    lineHeight: 42,
  },
  line: {
    width: '72%',
    maxWidth: 260,
    height: 3,
    borderRadius: radius.full,
  },
});
