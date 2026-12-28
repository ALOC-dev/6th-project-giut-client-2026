import { CalendarBlankIcon } from 'phosphor-react-native';
import { StyleSheet } from 'react-native';

import { Press, Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import { formatActivityMonth } from './activityHistoryForm';

type MonthFieldProps = {
  label: string; // 스크린리더용 이름 (예: 시작 날짜)
  value: string | null; // 'YYYY-MM'
  disabled?: boolean;
  onPress: () => void;
};

// 연·월 칸. 누르면 연·월 선택 바텀시트가 열려요
export function MonthField({ label, value, disabled = false, onPress }: MonthFieldProps) {
  const [year, month] = value?.split('-') ?? [];

  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value ? `${year}년 ${Number(month)}월` : '선택 안 함'}`}
      accessibilityState={{ disabled }}
      style={[S.box, disabled && S.boxDisabled]}
    >
      <Text
        color={disabled ? 'textDisabled' : value ? 'ink' : 'textMuted'}
        numberOfLines={1}
        style={S.text}
      >
        {value ? formatActivityMonth(value) : '연·월 선택'}
      </Text>
      <CalendarBlankIcon size={18} color={disabled ? color.textDisabled : color.ink} />
    </Press>
  );
}

const S = StyleSheet.create({
  box: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[4],
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    backgroundColor: color.surface,
  },
  boxDisabled: {
    backgroundColor: color.surfaceSunken,
  },
  text: {
    flex: 1,
  },
});
