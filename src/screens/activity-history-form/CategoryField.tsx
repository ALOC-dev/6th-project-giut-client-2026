import { StyleSheet, View } from 'react-native';

import type { ActivityCategory } from '@/api/profile';
import { Press, Text } from '@/components/ui';
// mypage 묶음(index)은 화면 전체를 불러와서 색 파일을 바로 불러와요
import { ACTIVITY_CATEGORY_COLOR } from '@/screens/mypage/activityCategoryColor';
import { color, radius, space } from '@/theme';

import { ACTIVITY_CATEGORIES } from './activityHistoryForm';

type CategoryFieldProps = {
  value: ActivityCategory | null;
  onChange: (category: ActivityCategory) => void;
};

// 카테고리 하나 고르기 (수상, 대외활동, 동아리, 인턴, 자격증)
// 고른 카테고리는 마이페이지 배지와 같은 색으로 보여요
export function CategoryField({ value, onChange }: CategoryFieldProps) {
  return (
    <View style={S.options} accessibilityRole="radiogroup" accessibilityLabel="카테고리">
      {ACTIVITY_CATEGORIES.map((option) => {
        const selected = option.value === value;
        const tone = ACTIVITY_CATEGORY_COLOR[option.value];
        return (
          <Press
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            style={[
              S.option,
              // 배경은 배지 색, 테두리는 글자 색으로 고른 걸 또렷하게 보여줘요
              selected && { backgroundColor: tone.tint, borderColor: tone.text },
            ]}
          >
            <Text variant="caption" color={selected ? tone.text : 'textBody'}>
              {option.label}
            </Text>
          </Press>
        );
      })}
    </View>
  );
}

const S = StyleSheet.create({
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[2],
  },
  option: {
    height: 40,
    paddingHorizontal: space[3.5],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.control,
    borderCurve: 'continuous',
    backgroundColor: color.surface,
  },
});
