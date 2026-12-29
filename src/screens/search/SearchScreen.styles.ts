import { StyleSheet } from 'react-native';

import { color, radius, shadow, space, text } from '@/theme';

export const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },

  // 위쪽 줄: 뒤로 가기 + 검색창
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingLeft: space[1],
    paddingRight: space[4],
    paddingVertical: space[2],
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flex: 1,
    minWidth: 0,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[3],
    borderRadius: radius.control,
    borderWidth: 1.5,
    borderColor: color.brandBorder,
    backgroundColor: color.surface,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    padding: 0,
    ...text.label,
    color: color.ink,
  },

  content: {
    paddingTop: space[4],
    paddingBottom: space[8],
  },
  section: {
    paddingHorizontal: space[5],
    gap: space[3],
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  divider: {
    height: 1,
    marginHorizontal: space[5],
    marginVertical: space[6],
    backgroundColor: color.lineSoft,
  },

  // 최근 검색 칩
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[2],
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: color.lineSoft,
    backgroundColor: color.surface,
    ...shadow.card,
  },
  chipLabel: {
    paddingLeft: space[3],
    paddingVertical: space[2],
  },
  chipRemove: {
    paddingLeft: space[2],
    paddingRight: space[3],
    paddingVertical: space[2],
  },

  // 인기 공모전
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: 44,
  },
  rankNumber: {
    width: 20,
  },
  rankTitle: {
    flex: 1,
  },
});
