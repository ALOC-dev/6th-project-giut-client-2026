import { CaretDoubleLeftIcon, CaretDoubleRightIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChevronIcon } from '@/components/icons';
import { BottomSheet, Text } from '@/components/ui';
import { color, space, text } from '@/theme';

import {
  addMonths,
  formatSpokenDate,
  getMonthDays,
  monthOf,
  todayIso,
  type CalendarMonth,
} from './calendar';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const DAY_SIZE = 36;
const TOUCH_SIZE = 44;

type DatePickerSheetProps = {
  visible: boolean;
  title: string; // 예: 시작일 선택
  value: string | null; // 지금 고른 날짜
  minDate?: string | null; // 이 날짜보다 앞은 고를 수 없어요 (종료일은 시작일부터)
  onSelect: (date: string) => void;
  onClose: () => void;
};

// 날짜 하나를 고르는 바텀시트. 날짜를 누르면 바로 고르고 닫혀요
export function DatePickerSheet({
  visible,
  title,
  value,
  minDate,
  onSelect,
  onClose,
}: DatePickerSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      {/* 열 때마다 고른 날짜(없으면 고를 수 있는 첫날, 그것도 없으면 오늘)가 있는 달부터 보여요 */}
      {visible && (
        <MonthCalendar
          value={value}
          minDate={minDate ?? null}
          onSelect={(date) => {
            onSelect(date);
            onClose();
          }}
        />
      )}
    </BottomSheet>
  );
}

type MonthCalendarProps = {
  value: string | null;
  minDate: string | null;
  onSelect: (date: string) => void;
};

function MonthCalendar({ value, minDate, onSelect }: MonthCalendarProps) {
  const today = todayIso();
  const [month, setMonth] = useState<CalendarMonth>(() => monthOf(value ?? minDate ?? today));
  const days = getMonthDays(month);

  const move = (delta: number) => setMonth((current) => addMonths(current, delta));

  return (
    <View>
      <View style={S.header}>
        <View style={S.navGroup}>
          <NavButton label="이전 해" onPress={() => move(-12)}>
            <CaretDoubleLeftIcon size={18} color={color.ink} />
          </NavButton>
          <NavButton label="이전 달" onPress={() => move(-1)}>
            <ChevronIcon dir="left" size={18} />
          </NavButton>
        </View>
        <Text variant="label" accessibilityRole="header">
          {`${month.year}년 ${month.month}월`}
        </Text>
        <View style={S.navGroup}>
          <NavButton label="다음 달" onPress={() => move(1)}>
            <ChevronIcon dir="right" size={18} />
          </NavButton>
          <NavButton label="다음 해" onPress={() => move(12)}>
            <CaretDoubleRightIcon size={18} color={color.ink} />
          </NavButton>
        </View>
      </View>

      <View style={S.weekRow}>
        {WEEKDAYS.map((weekday, index) => (
          <Text
            key={weekday}
            variant="badge"
            style={[
              S.weekday,
              { color: index === 0 ? color.daySun : index === 6 ? color.daySat : color.ink },
            ]}
          >
            {weekday}
          </Text>
        ))}
      </View>

      <View style={S.grid}>
        {days.map((day, index) => {
          if (day === null) return <View key={`blank-${index}`} style={S.cell} />;

          const selected = day.iso === value;
          const disabled = minDate !== null && day.iso < minDate;
          const isToday = day.iso === today;
          const label = [formatSpokenDate(day.iso), isToday ? '오늘' : null]
            .filter(Boolean)
            .join(', ');

          return (
            <Pressable
              key={day.iso}
              onPress={() => onSelect(day.iso)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected, disabled }}
              style={S.cell}
            >
              <View style={[S.day, selected && S.daySelected]}>
                <Text
                  style={[
                    S.dayText,
                    isToday && S.todayText,
                    disabled && S.disabledText,
                    selected && S.selectedText,
                  ]}
                >
                  {day.day}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

type NavButtonProps = {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
};

function NavButton({ label, onPress, children }: NavButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={S.navButton}
    >
      {children}
    </Pressable>
  );
}

const S = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: space[4],
  },
  navGroup: {
    flexDirection: 'row',
  },
  navButton: {
    width: TOUCH_SIZE,
    height: TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: space[3],
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: space[1],
  },
  cell: {
    width: `${100 / 7}%`,
    height: TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    width: DAY_SIZE,
    height: DAY_SIZE,
    borderRadius: DAY_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  daySelected: {
    backgroundColor: color.brand,
  },
  dayText: {
    ...text.caption,
    color: color.ink,
  },
  todayText: {
    color: color.brand,
    fontWeight: text.badge.fontWeight,
  },
  disabledText: {
    color: color.textDisabled,
  },
  selectedText: {
    color: color.surface,
    fontWeight: text.badge.fontWeight,
  },
});
