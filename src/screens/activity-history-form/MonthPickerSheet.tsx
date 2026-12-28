import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChevronIcon } from '@/components/icons';
import { BottomSheet, Text } from '@/components/ui';
// portfolio-form 묶음(index)은 화면 전체를 불러와서 파일을 바로 불러와요
import { todayIso } from '@/screens/portfolio-form/calendar';
import { color, space, text } from '@/theme';

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);
const MONTH_HEIGHT = 40;
const TOUCH_SIZE = 44;

const toMonth = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`;

type MonthPickerSheetProps = {
  visible: boolean;
  title: string; // 예: 시작 날짜 선택
  value: string | null; // 지금 고른 연·월 ('YYYY-MM')
  minMonth?: string | null; // 이 달보다 앞은 고를 수 없어요 (종료 날짜는 시작 날짜부터)
  onSelect: (month: string) => void;
  onClose: () => void;
};

// 연·월 하나를 고르는 바텀시트. 포트폴리오 날짜 고르기와 같은 모양이고, 달을 누르면 바로 고르고 닫혀요
// 미래 연·월도 고를 수 있어요
export function MonthPickerSheet({
  visible,
  title,
  value,
  minMonth,
  onSelect,
  onClose,
}: MonthPickerSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      {/* 열 때마다 고른 달(없으면 고를 수 있는 첫 달, 그것도 없으면 이번 달)이 있는 해부터 보여요 */}
      {visible && (
        <YearMonths
          value={value}
          minMonth={minMonth ?? null}
          onSelect={(month) => {
            onSelect(month);
            onClose();
          }}
        />
      )}
    </BottomSheet>
  );
}

type YearMonthsProps = {
  value: string | null;
  minMonth: string | null;
  onSelect: (month: string) => void;
};

function YearMonths({ value, minMonth, onSelect }: YearMonthsProps) {
  const thisMonth = todayIso().slice(0, 7);
  const [year, setYear] = useState(() => Number((value ?? minMonth ?? thisMonth).slice(0, 4)));

  return (
    <View>
      <View style={S.header}>
        <NavButton label="이전 해" onPress={() => setYear((current) => current - 1)}>
          <ChevronIcon dir="left" size={18} />
        </NavButton>
        <Text variant="label" accessibilityRole="header">
          {`${year}년`}
        </Text>
        <NavButton label="다음 해" onPress={() => setYear((current) => current + 1)}>
          <ChevronIcon dir="right" size={18} />
        </NavButton>
      </View>

      <View style={S.grid}>
        {MONTHS.map((monthNumber) => {
          const month = toMonth(year, monthNumber);
          const selected = month === value;
          // 'YYYY-MM'은 글자 순서가 날짜 순서와 같아요
          const disabled = minMonth !== null && month < minMonth;
          const isThisMonth = month === thisMonth;
          const label = [`${year}년 ${monthNumber}월`, isThisMonth ? '이번 달' : null]
            .filter(Boolean)
            .join(', ');

          return (
            <Pressable
              key={month}
              onPress={() => onSelect(month)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected, disabled }}
              style={S.cell}
            >
              <View style={[S.month, selected && S.monthSelected]}>
                <Text
                  style={[
                    S.monthText,
                    isThisMonth && S.thisMonthText,
                    disabled && S.disabledText,
                    selected && S.selectedText,
                  ]}
                >
                  {`${monthNumber}월`}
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
  navButton: {
    width: TOUCH_SIZE,
    height: TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 한 줄에 4달씩, 3줄
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: space[2],
  },
  cell: {
    width: '25%',
    height: TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  month: {
    width: '80%',
    height: MONTH_HEIGHT,
    borderRadius: MONTH_HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthSelected: {
    backgroundColor: color.brand,
  },
  monthText: {
    ...text.caption,
    color: color.ink,
  },
  thisMonthText: {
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
