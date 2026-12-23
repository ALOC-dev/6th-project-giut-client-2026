import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

type ReadOnlyFieldProps = {
  value: string;
  label: string; // 스크린리더용 이름
};

// 바꿀 수 없는 값을 입력 칸과 같은 모양으로 보여줘요 (예: 이름, 학과)
// 눌러도 반응하지 않고, 글자 수나 화살표 같은 표시도 없어요
export function ReadOnlyField({ value, label }: ReadOnlyFieldProps) {
  return (
    <View accessible accessibilityLabel={`${label}, ${value}`} style={S.box}>
      <Text color="ink" numberOfLines={1} style={S.value}>
        {value}
      </Text>
    </View>
  );
}

// 다른 입력 칸(CountedInput, DepartmentField)과 같은 크기와 테두리
const S = StyleSheet.create({
  box: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[4],
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    backgroundColor: color.surface,
  },
  value: {
    flex: 1,
  },
});
