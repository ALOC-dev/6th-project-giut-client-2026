import { StyleSheet } from 'react-native';

import { color, radius, shadow, space } from '@/theme';

// 왼쪽 타임라인 칸 너비
export const TIMELINE_WIDTH = 78;

export const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  heading: {
    paddingHorizontal: space[5],
    paddingTop: space[2],
    paddingBottom: space[5],
    gap: space[2],
    borderBottomWidth: 1,
    borderBottomColor: color.lineSoft,
    marginBottom: space[4],
  },
  list: {
    paddingRight: space[4],
    paddingBottom: space[8],
  },
  empty: {
    paddingTop: space[8],
    alignItems: 'center',
    gap: space[1],
  },
  footer: {
    paddingVertical: space[4],
  },

  // 타임라인 한 줄: 왼쪽 날짜 칸 + 오른쪽 카드
  row: {
    flexDirection: 'row',
  },
  timeline: {
    width: TIMELINE_WIDTH,
    alignItems: 'center',
  },
  // 세로 점선. 줄마다 위아래 끝까지 그려서 이어져 보여요
  // (iOS는 한쪽 테두리만 점선으로 그리지 못해서 폭 2짜리 상자의 테두리 전체를 점선으로 그려요)
  dashedLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: color.line,
  },
  cardColumn: {
    flex: 1,
    paddingBottom: space[3],
    gap: space[2],
  },
  todayLabel: {
    marginTop: space[1],
  },

  // 공모전 카드
  // 카드 겉모양. 안에 카드 버튼(왼쪽)과 스크랩 버튼(오른쪽)이 나란히 있어요
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingRight: space[2],
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.lineSoft,
    backgroundColor: color.surface,
    ...shadow.card,
  },
  cardPress: {
    flex: 1,
    paddingVertical: space[4],
    paddingLeft: space[4],
    borderRadius: radius.card,
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
    gap: space[1],
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    marginTop: space[1],
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scrap: {
    width: 44,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[0.5],
  },
});
