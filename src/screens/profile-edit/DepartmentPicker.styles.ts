import { StyleSheet } from 'react-native';

import { color, radius, space, text } from '@/theme';

const COLLEGE_COLUMN = 104;
const SEARCH_HEIGHT = 48;

export const S = StyleSheet.create({
  search: {
    height: SEARCH_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[3.5],
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
  },
  // 기웃허브 검색창과 같은 방식. 높이는 검색창 상자가 정하고,
  // 입력 칸은 여백 없이 글자 높이만큼만 차지해서 상자 가운데에 놓여요
  // (높이를 늘리거나 위아래 여백을 주면 iPhone에서 글자가 아래로 내려가요)
  searchInput: {
    flex: 1,
    minWidth: 0,
    padding: 0,
    ...text.body,
    color: color.ink,
  },
  list: {
    flex: 1,
    flexDirection: 'row',
  },
  colleges: {
    width: COLLEGE_COLUMN,
    flexGrow: 0,
    backgroundColor: color.surfaceSunken,
  },
  college: {
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: space[3],
  },
  collegeSelected: {
    backgroundColor: color.surface,
  },
  collegeTextSelected: {
    fontWeight: '800',
  },
  departments: {
    flex: 1,
  },
  department: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[4],
    borderBottomWidth: 1,
    borderBottomColor: color.lineSoft,
  },
  departmentSelected: {
    backgroundColor: color.brandSoft,
  },
  departmentName: {
    flex: 1,
  },
  noResult: {
    paddingVertical: space[8],
    textAlign: 'center',
  },
});
