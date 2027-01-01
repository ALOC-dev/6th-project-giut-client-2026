import { StyleSheet } from 'react-native';

import { color, radius, space } from '@/theme';

export const S = StyleSheet.create({
  wrap: {
    gap: space[3],
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[2],
  },
  chip: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingHorizontal: space[3.5],
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.full,
    backgroundColor: color.surface,
  },
  // 검은색 대신 연한 파랑 배경 + 파란 테두리 + 체크
  chipSelected: {
    borderColor: color.brand,
    backgroundColor: color.brandTint,
  },
  moreChip: {
    borderColor: color.surfaceMuted,
    backgroundColor: color.surfaceMuted,
  },
  disabled: {
    opacity: 0.4,
  },
});
