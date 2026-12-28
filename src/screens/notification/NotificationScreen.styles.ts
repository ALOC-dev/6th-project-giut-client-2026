import { StyleSheet } from 'react-native';

import { color, space } from '@/theme';

export const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[5],
    paddingTop: space[2],
    paddingBottom: space[4],
    gap: space[3],
  },
  titleBlock: {
    flex: 1,
    gap: space[1],
  },
  unreadCount: {
    fontWeight: '700',
  },
  list: {
    paddingBottom: space[8],
    flexGrow: 1,
  },
  sectionTitle: {
    paddingHorizontal: space[5],
    paddingTop: space[5],
    paddingBottom: space[2],
  },
  item: {
    paddingHorizontal: space[5],
    paddingVertical: space[4],
    borderBottomWidth: 1,
    borderBottomColor: color.lineSoft,
  },
  empty: {
    flex: 1,
    paddingVertical: space[8],
    alignItems: 'center',
  },
});
