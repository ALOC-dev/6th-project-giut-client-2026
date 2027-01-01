import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/ui';
import { color, shadow, space } from '@/theme';
import { formatWeekday } from '@/utils/date';

import { getPinPath } from './pinPath';

// 오늘 핀은 조금 더 크게. size는 동그라미 지름, height는 뾰족한 끝까지의 높이예요
const PIN = { size: 40, height: 47 };
const PIN_TODAY = { size: 46, height: 55 };
const BORDER = 1;

// 날짜 핀. 오늘만 파랗고 조금 더 크게
export function DatePin({ date, isToday }: { date: string; isToday: boolean }) {
  const { size, height } = isToday ? PIN_TODAY : PIN;
  const textColor = isToday ? 'surface' : 'ink';
  const circle = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View
      style={[S.pin, isToday && S.pinToday, { width: size, height }]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {/* 그림자는 동그라미에만 줘요. 그 위를 핀 모양이 덮어요 */}
      <View style={[S.shadow, circle, isToday && S.shadowToday]} />
      <Svg width={size} height={height} style={StyleSheet.absoluteFill}>
        <Path
          d={getPinPath(size, height, BORDER)}
          fill={isToday ? color.brand : color.surface}
          stroke={isToday ? color.brand : color.lineSoft}
          strokeWidth={BORDER}
        />
      </Svg>
      <View style={[S.text, circle]}>
        <Text variant="titleSm" color={textColor} style={S.day}>
          {Number(date.slice(8, 10))}
        </Text>
        <Text variant="micro" color={textColor}>
          {formatWeekday(date)}
        </Text>
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  pin: {
    marginTop: space[4],
  },
  pinToday: {
    // 오늘은 카드 위에 "오늘 마감" 글자가 있어서 그만큼 내려요
    marginTop: space[4] + 26,
  },
  shadow: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: color.surface,
    ...shadow.control,
  },
  shadowToday: {
    backgroundColor: color.brand,
    ...shadow.brand,
  },
  text: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    fontSize: 15,
    lineHeight: 17,
  },
});
