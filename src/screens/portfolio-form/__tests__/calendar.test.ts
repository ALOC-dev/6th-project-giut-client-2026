import {
  addMonths,
  formatSpokenDate,
  getMonthDays,
  monthOf,
  todayIso,
  toIsoDate,
} from '../calendar';

describe('calendar', () => {
  it('formats dates with two-digit month and day', () => {
    expect(toIsoDate(2026, 3, 1)).toBe('2026-03-01');
    expect(todayIso(new Date(2026, 11, 27))).toBe('2026-12-27');
  });

  it('finds the month of a date', () => {
    expect(monthOf('2026-03-15')).toEqual({ year: 2026, month: 3 });
  });

  it('moves across years', () => {
    expect(addMonths({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
    expect(addMonths({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(addMonths({ year: 2026, month: 3 }, -12)).toEqual({ year: 2025, month: 3 });
  });

  it('starts the month on its weekday and counts its days', () => {
    // 2026년 3월 1일은 일요일, 2월 1일도 일요일(2월은 28일까지)
    const march = getMonthDays({ year: 2026, month: 3 });
    expect(march[0]).toEqual({ iso: '2026-03-01', day: 1 });
    expect(march).toHaveLength(31);

    // 2026년 4월 1일은 수요일이라 앞에 빈칸 3개
    const april = getMonthDays({ year: 2026, month: 4 });
    expect(april.slice(0, 4)).toEqual([null, null, null, { iso: '2026-04-01', day: 1 }]);
    expect(april.filter(Boolean)).toHaveLength(30);

    // 윤년 2월
    expect(getMonthDays({ year: 2028, month: 2 }).filter(Boolean)).toHaveLength(29);
  });

  it('reads a date aloud in Korean', () => {
    expect(formatSpokenDate('2026-03-01')).toBe('2026년 3월 1일');
  });
});
