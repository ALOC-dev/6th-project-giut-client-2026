import type { Contest } from '@/screens/contests/contest';

import { formatClosingSoonPeriod, groupByDeadline, toTimelineRows } from '../closingSoon';

const contest = (id: string, deadline: string | null) => ({ id, deadline }) as Contest;

describe('groupByDeadline', () => {
  it('groups by deadline in the server order and marks today', () => {
    const groups = groupByDeadline(
      [
        contest('1', '2026-11-12'),
        contest('2', '2026-11-12'),
        contest('3', '2026-11-13'),
        // 다음 페이지에 같은 공모전이 또 오면 한 번만
        contest('2', '2026-11-12'),
        // 마감일이 없으면 날짜를 그릴 수 없어서 빼요
        contest('4', null),
      ],
      '2026-11-12',
    );

    expect(
      groups.map(({ date, isToday, contests }) => [date, isToday, contests.map((c) => c.id)]),
    ).toEqual([
      ['2026-11-12', true, ['1', '2']],
      ['2026-11-13', false, ['3']],
    ]);
  });

  it('draws the date only on the first contest of each date', () => {
    const rows = toTimelineRows(
      groupByDeadline(
        [contest('1', '2026-11-12'), contest('2', '2026-11-12'), contest('3', '2026-11-13')],
        '2026-11-12',
      ),
    );

    expect(rows.map(({ contest: c, firstOfDate }) => [c.id, firstOfDate])).toEqual([
      ['1', true],
      ['2', false],
      ['3', true],
    ]);
  });
});

describe('formatClosingSoonPeriod', () => {
  const base = new Date(2026, 10, 12, 15, 0); // 2026-11-12 (목) 오후 3시

  it('shows today through six days later', () => {
    expect(formatClosingSoonPeriod([], base)).toBe('11.12(목) ~ 11.18(수)');
  });

  it('stretches to the seventh day when such a contest came', () => {
    const groups = groupByDeadline([contest('1', '2026-11-19')], '2026-11-12');

    expect(formatClosingSoonPeriod(groups, base)).toBe('11.12(목) ~ 11.19(목)');
  });
});
