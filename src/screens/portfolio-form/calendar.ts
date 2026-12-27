// 날짜 고르기 달력에서 쓰는 계산. 날짜는 'YYYY-MM-DD' 문자열로 주고받아요
// 같은 형식이라 문자열 크기 비교(<, >)가 날짜 앞뒤 비교와 같아요

export type CalendarMonth = { year: number; month: number }; // month: 1~12

export type CalendarDay = { iso: string; day: number };

const pad = (value: number) => String(value).padStart(2, '0');

export function toIsoDate(year: number, month: number, day: number) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function todayIso(now = new Date()) {
  return toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

// 'YYYY-MM-DD'가 들어 있는 달
export function monthOf(iso: string): CalendarMonth {
  const [year, month] = iso.split('-').map(Number);
  return { year, month };
}

// 몇 달 앞뒤로 옮기기 (-12면 1년 전)
export function addMonths({ year, month }: CalendarMonth, delta: number): CalendarMonth {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

// 달력 한 장의 칸. 일요일부터 시작하고, 1일 앞의 빈칸은 null이에요
export function getMonthDays({ year, month }: CalendarMonth): (CalendarDay | null)[] {
  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const blanks: null[] = Array.from({ length: firstWeekday }, () => null);
  const days = Array.from({ length: daysInMonth }, (_, index) => ({
    iso: toIsoDate(year, month, index + 1),
    day: index + 1,
  }));
  return [...blanks, ...days];
}

// 스크린리더용: '2026-03-01' → '2026년 3월 1일'
export function formatSpokenDate(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  return `${year}년 ${month}월 ${day}일`;
}
