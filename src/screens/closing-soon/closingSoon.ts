import type { Contest } from '@/screens/contests/contest';
import { formatMonthDay, formatWeekday, toLocalIsoDate } from '@/utils/date';

// 마감일이 같은 공모전 묶음
export type DeadlineGroup = {
  date: string; // 'YYYY-MM-DD'
  isToday: boolean;
  contests: Contest[];
};

// 타임라인 한 줄. 날짜의 첫 공모전에만 날짜 말풍선을 그려요
export type TimelineRow = {
  contest: Contest;
  date: string;
  isToday: boolean;
  firstOfDate: boolean;
};

// 서버가 준 순서(마감이 가까운 순)대로 마감일별로 묶어요
// 페이지를 이어 붙이다 같은 공모전이 또 오면(목록이 그 사이 바뀐 경우) 한 번만 보여줘요
// 마감일이 없는 공모전은 서버가 주지 않지만, 혹시 있으면 날짜를 그릴 수 없어서 빼요
export function groupByDeadline(contests: readonly Contest[], today: string): DeadlineGroup[] {
  const seen = new Set<string>();
  const groups: DeadlineGroup[] = [];
  for (const contest of contests) {
    if (contest.deadline === null || seen.has(contest.id)) continue;
    seen.add(contest.id);
    const last = groups[groups.length - 1];
    if (last?.date === contest.deadline) {
      last.contests.push(contest);
    } else {
      groups.push({
        date: contest.deadline,
        isToday: contest.deadline === today,
        contests: [contest],
      });
    }
  }
  return groups;
}

export function toTimelineRows(groups: readonly DeadlineGroup[]): TimelineRow[] {
  return groups.flatMap(({ date, isToday, contests }) =>
    contests.map((contest, index) => ({ contest, date, isToday, firstOfDate: index === 0 })),
  );
}

// '2026-11-12' → '11.12(목)'
const formatDayLabel = (date: string) => `${formatMonthDay(date)}(${formatWeekday(date)})`;

// 머리말의 기간. 오늘부터 6일 뒤까지 (예: 11.12(목) ~ 11.18(수))
// 서버는 지금 시각부터 7일 안을 줘서 7일째 날이 섞일 수 있는데, 그러면 그 날까지 늘려요
export function formatClosingSoonPeriod(groups: readonly DeadlineGroup[], base: Date = new Date()) {
  const start = toLocalIsoDate(base);
  const weekEnd = toLocalIsoDate(base, 6);
  const lastDate = groups[groups.length - 1]?.date;
  const end = lastDate !== undefined && lastDate > weekEnd ? lastDate : weekEnd;
  return `${formatDayLabel(start)} ~ ${formatDayLabel(end)}`;
}
