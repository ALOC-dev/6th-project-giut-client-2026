import { CalendarBlankIcon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import { CheckIcon } from '@/components/icons';
import { Press, Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import { formatSpokenDate } from './calendar';

const CHECKBOX_SIZE = 18;

type PeriodFieldProps = {
  startDate: string | null;
  endDate: string | null;
  ongoing: boolean;
  onPressStart: () => void;
  onPressEnd: () => void;
  onToggleOngoing: () => void;
};

// 진행 기간. 제목 오른쪽에 진행 중 체크, 아래에 시작일 – 종료일
// 날짜 칸을 누르면 달력 바텀시트가 열려요. 진행 중이면 종료일은 누를 수 없어요
export function PeriodField({
  startDate,
  endDate,
  ongoing,
  onPressStart,
  onPressEnd,
  onToggleOngoing,
}: PeriodFieldProps) {
  return (
    <View style={S.field}>
      <View style={S.header}>
        <Text variant="titleSm">진행 기간</Text>
        <Press
          onPress={onToggleOngoing}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: ongoing }}
          hitSlop={space[3]}
          style={S.ongoing}
        >
          <View style={[S.checkbox, ongoing && S.checkboxChecked]}>
            {ongoing && <CheckIcon size={10} color={color.surface} />}
          </View>
          <Text variant="caption" color="textMuted">
            진행 중
          </Text>
        </Press>
      </View>

      <View style={S.dates}>
        <DateButton label="시작일" value={startDate} onPress={onPressStart} />
        <Text color="textFaint" importantForAccessibility="no" accessibilityElementsHidden>
          –
        </Text>
        <DateButton
          label="종료일"
          value={ongoing ? null : endDate}
          disabled={ongoing}
          onPress={onPressEnd}
        />
      </View>
    </View>
  );
}

type DateButtonProps = {
  label: string;
  value: string | null;
  disabled?: boolean;
  onPress: () => void;
};

function DateButton({ label, value, disabled = false, onPress }: DateButtonProps) {
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value ? formatSpokenDate(value) : '선택 안 함'}`}
      accessibilityState={{ disabled }}
      style={[S.dateButton, disabled && S.dateButtonDisabled]}
    >
      <Text
        color={disabled ? 'textDisabled' : value ? 'ink' : 'textMuted'}
        numberOfLines={1}
        style={S.dateText}
      >
        {value ?? '연도-월-일'}
      </Text>
      <CalendarBlankIcon size={18} color={disabled ? color.textDisabled : color.ink} />
    </Press>
  );
}

const S = StyleSheet.create({
  field: {
    gap: space[2.5],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ongoing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1.5],
  },
  checkbox: {
    width: CHECKBOX_SIZE,
    height: CHECKBOX_SIZE,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.surface,
  },
  checkboxChecked: {
    borderColor: color.brand,
    backgroundColor: color.brand,
  },
  dates: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2.5],
  },
  dateButton: {
    flex: 1,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[2],
    paddingHorizontal: space[4],
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    backgroundColor: color.surface,
  },
  dateButtonDisabled: {
    backgroundColor: color.surfaceSunken,
  },
  dateText: {
    flexShrink: 1,
  },
});
