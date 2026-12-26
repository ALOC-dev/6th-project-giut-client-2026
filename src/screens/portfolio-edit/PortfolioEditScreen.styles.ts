import { StyleSheet } from 'react-native';

import { color, radius, shadow, space } from '@/theme';

const THUMBNAIL = 44;
const CHECKBOX = 20;
export const STAR_ICON = 20;
const CHECK_BUTTON_PADDING_RIGHT = space[1];

// 체크 버튼, 별 버튼의 보이는 크기. 화면에서 touchSize로 누르는 영역을 44까지 넓혀요
export const CHECK_BUTTON_WIDTH = CHECKBOX + CHECK_BUTTON_PADDING_RIGHT;
export const STAR_BUTTON_SIZE = STAR_ICON + space[2] * 2;

export const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  content: {
    paddingBottom: space[6],
  },
  top: {
    paddingTop: space[3],
    paddingHorizontal: space[5],
    paddingBottom: space[5],
    gap: space[4],
  },

  // 상단 안내 카드
  summary: {
    padding: space[4],
    gap: space[3],
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: color.lineSoft,
    backgroundColor: color.surface,
    ...shadow.card,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  segments: {
    flexDirection: 'row',
    gap: space[1],
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: color.line,
  },
  segmentFilled: {
    backgroundColor: color.brand,
  },

  // 새 포트폴리오 추가
  addButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1.5],
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: color.brandBorder,
    backgroundColor: color.brandSoft,
  },

  // 노출 중, 보관함
  section: {
    paddingHorizontal: space[5],
  },
  sectionTitle: {
    paddingTop: space[2],
    paddingBottom: space[1],
  },
  sectionGap: {
    height: space[2],
    marginVertical: space[4],
    backgroundColor: color.surfaceSunken,
  },
  empty: {
    paddingVertical: space[8],
    textAlign: 'center',
  },

  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: color.lineSoft,
  },
  checkButton: {
    paddingVertical: space[3],
    paddingRight: CHECK_BUTTON_PADDING_RIGHT,
  },
  checkbox: {
    width: CHECKBOX,
    height: CHECKBOX,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: color.textDisabled,
    backgroundColor: color.surface,
  },
  checkboxChecked: {
    borderColor: color.brand,
    backgroundColor: color.brand,
  },
  rowBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingVertical: space[3],
  },
  thumbnail: {
    width: THUMBNAIL,
    height: THUMBNAIL,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: color.surfaceMuted,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  rowTexts: {
    flex: 1,
    gap: space[0.5],
  },
  archived: {
    opacity: 0.5,
  },
  starButton: {
    padding: space[2],
    marginRight: -space[2],
  },

  footer: {
    paddingTop: space[3],
    paddingHorizontal: space[5],
    borderTopWidth: 1,
    borderTopColor: color.lineSoft,
    backgroundColor: color.surface,
  },
});
