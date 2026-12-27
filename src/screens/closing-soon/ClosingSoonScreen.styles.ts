import { StyleSheet } from 'react-native';

import { color, radius, shadow, space } from '@/theme';

// 왼쪽 타임라인 칸 너비와 날짜 말풍선 크기
export const TIMELINE_WIDTH = 78;
const PIN_SIZE = 40;
const PIN_TIP = 11; // 꼬리(마름모)가 되는 정사각형 한 변
// 오늘 핀은 조금 더 크게
const PIN_TODAY_SIZE = 46;
const PIN_TODAY_TIP = 13;
const PIN_BORDER = 1;

// 날짜 말풍선 모양 (동그라미 + 아래 뾰족한 꼬리). 크기만 받아서 같은 계산으로 그려요
// 두 겹으로 그려요. 뒤 겹: 동그라미와 마름모 각각에 윤곽선과 그림자
// 앞 겹: 윤곽선 안쪽만큼 작은 같은 색 도형으로 덮어서, 둘이 만나는 안쪽 선을 지워요
// 그러면 윤곽선과 그림자가 한 덩어리 모양의 바깥에만 남아요
function createPinStyles(size: number, tip: number) {
  // 마름모 중심을 동그라미 바닥 바로 위에 둬요 (아래 꼭짓점이 동그라미 밖으로 나와요)
  const tipTop = size - 1 - tip / 2 - 1;
  // 마름모 아래 꼭짓점까지 높이 (정사각형 대각선의 절반)
  const height = Math.ceil(size - 1 + (tip * Math.SQRT2) / 2);

  return StyleSheet.create({
    pin: {
      width: size,
      height,
    },
    circle: {
      position: 'absolute',
      top: 0,
      left: 0,
      width: size,
      height: size,
      borderRadius: size / 2,
      borderWidth: PIN_BORDER,
      borderColor: color.lineSoft,
      backgroundColor: color.surface,
      ...shadow.control,
    },
    tip: {
      position: 'absolute',
      top: tipTop,
      left: (size - tip) / 2,
      width: tip,
      height: tip,
      transform: [{ rotate: '45deg' }],
      borderWidth: PIN_BORDER,
      borderColor: color.lineSoft,
      backgroundColor: color.surface,
      ...shadow.control,
    },
    circleFill: {
      position: 'absolute',
      top: PIN_BORDER,
      left: PIN_BORDER,
      width: size - PIN_BORDER * 2,
      height: size - PIN_BORDER * 2,
      borderRadius: size / 2,
      backgroundColor: color.surface,
    },
    tipFill: {
      position: 'absolute',
      top: tipTop + PIN_BORDER,
      left: (size - tip) / 2 + PIN_BORDER,
      width: tip - PIN_BORDER * 2,
      height: tip - PIN_BORDER * 2,
      transform: [{ rotate: '45deg' }],
      backgroundColor: color.surface,
    },
    // 날짜와 요일 글자 (맨 앞)
    text: {
      position: 'absolute',
      top: 0,
      left: 0,
      width: size,
      height: size,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
}

export const PIN = createPinStyles(PIN_SIZE, PIN_TIP);
export const PIN_TODAY = createPinStyles(PIN_TODAY_SIZE, PIN_TODAY_TIP);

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

  // 날짜 말풍선 자리 (모양은 위의 PIN, PIN_TODAY)
  pin: {
    marginTop: space[4],
  },
  pinTodayOffset: {
    // 오늘은 카드 위에 "오늘 마감" 글자가 있어서 그만큼 내려요
    marginTop: space[4] + 26,
  },
  pinOutlineToday: {
    borderColor: color.brand,
    backgroundColor: color.brand,
    ...shadow.brand,
  },
  pinFillToday: {
    backgroundColor: color.brand,
  },
  pinDay: {
    fontSize: 15,
    lineHeight: 17,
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
