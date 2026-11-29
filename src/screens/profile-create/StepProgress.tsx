import { StyleSheet, View } from 'react-native';

import { color, radius, space } from '@/theme';

type StepProgressProps = {
  step: number; // 1부터
  total: number;
};

// 단계 수만큼 막대를 나눠서, 지나온 단계까지 파란색으로 칠해요
export function StepProgress({ step, total }: StepProgressProps) {
  return (
    <View
      style={S.row}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: total, now: step }}
    >
      {Array.from({ length: total }, (_, index) => (
        <View key={index} style={[S.segment, index < step && S.segmentActive]} />
      ))}
    </View>
  );
}

const S = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: space[1],
  },
  segment: {
    flex: 1,
    height: space[1],
    borderRadius: radius.full,
    backgroundColor: color.lineSoft,
  },
  segmentActive: {
    backgroundColor: color.brand,
  },
});
