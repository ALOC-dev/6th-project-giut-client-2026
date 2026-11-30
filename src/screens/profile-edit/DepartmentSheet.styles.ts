import { StyleSheet } from 'react-native';

import { color, space } from '@/theme';

export const S = StyleSheet.create({
  // 단과대 열이 시트 왼쪽 끝에 붙도록 기본 좌우 여백을 없애요
  content: {
    flex: 1,
    paddingHorizontal: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: space[5],
  },
  headerTexts: {
    gap: space[0.5],
  },
  closeButton: {
    width: 44,
    height: 44,
    marginTop: -space[2],
    marginRight: -space[3],
    alignItems: 'center',
    justifyContent: 'center',
  },
  search: {
    marginTop: space[3],
    marginHorizontal: space[5],
    marginBottom: space[3],
  },
  list: {
    borderTopWidth: 1,
    borderTopColor: color.lineSoft,
  },
});
