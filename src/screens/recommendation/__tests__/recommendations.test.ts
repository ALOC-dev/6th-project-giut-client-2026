import type { Contest } from '@/screens/contests/contest';

import { createRecommendationMocks, getRecommendedContests } from '../recommendations';

const base = new Date(2026, 11, 28); // 2026-12-28

const contest = (id: string, deadline: string | null, views: number): Contest => ({
  id,
  org: '주최',
  title: id,
  deadline,
  category: 'ETC',
  activityType: 'COMPETITION',
  status: 'OPEN',
  teamCount: 0,
  views,
  scraps: 0,
  activityFrom: null,
  activityTo: null,
});

describe('recommendations', () => {
  it('makes mock deadlines from today so they never all expire', () => {
    const mocks = createRecommendationMocks(base);

    expect(mocks.find((item) => item.id === 'rec-1')?.deadline).toBe('2026-12-28');
    expect(mocks.find((item) => item.id === 'rec-2')?.deadline).toBe('2027-01-03');
    expect(mocks.find((item) => item.id === 'rec-8')).toMatchObject({
      deadline: '2026-12-26',
      status: 'CLOSED',
    });
  });

  it('recommends contests still open, most viewed first', () => {
    const result = getRecommendedContests(
      [
        contest('closed', '2026-12-27', 9999),
        contest('today', '2026-12-28', 100),
        contest('popular', '2027-01-10', 500),
        contest('no-deadline', null, 800),
        contest('quiet', '2027-01-02', 50),
      ],
      base,
    );

    expect(result.map((item) => item.id)).toEqual(['popular', 'today', 'quiet']);
  });

  it('shows every open mock in the recommendation', () => {
    const result = getRecommendedContests(createRecommendationMocks(base), base);

    expect(result).toHaveLength(7);
    expect(result[0].id).toBe('rec-2');
    expect(result.some((item) => item.id === 'rec-8')).toBe(false);
  });
});
