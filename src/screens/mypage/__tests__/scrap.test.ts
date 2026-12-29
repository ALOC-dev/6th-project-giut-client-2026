import type { InfiniteData } from '@tanstack/react-query';

import type { CompetitionPage } from '@/api';
import type { TeamPage, TeamSummary } from '@/api/team';
import type { Contest } from '@/screens/contests/contest';

import { toPostScrap, toPostScraps, toTeamScrap, toTeamScraps } from '../scrap';

const contest = (id: string, deadline: string | null = '2027-01-10'): Contest => ({
  id,
  org: '서울특별시',
  title: `공모전 ${id}`,
  deadline,
  category: 'AI_DATA',
  activityType: 'HACKATHON',
  status: 'OPEN',
  teamCount: 2,
  views: 10,
  scraps: 3,
  activityFrom: null,
  activityTo: null,
});

const team = (teamId: number, overrides: Partial<TeamSummary> = {}): TeamSummary => ({
  teamId,
  competitionId: 3,
  leaderUserId: 12,
  name: `팀 ${teamId}`,
  activityMode: 'ONLINE',
  maxMemberCount: 4,
  currentMemberCount: 2,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00Z',
  scrapped: true,
  competitionTitle: '데이터 공모전',
  ...overrides,
});

const competitionPages = (...pages: Contest[][]): InfiniteData<CompetitionPage> => ({
  pages: pages.map((contests, page) => ({
    contests,
    scrappedIds: contests.map(({ id }) => id),
    page,
    totalElements: 0,
    totalPages: pages.length,
    hasNext: page < pages.length - 1,
  })),
  pageParams: pages.map((_, page) => page),
});

const teamPages = (...pages: TeamSummary[][]): InfiniteData<TeamPage> => ({
  pages: pages.map((teams, page) => ({
    teams,
    page,
    size: 20,
    totalElements: 0,
    totalPages: pages.length,
    hasNext: page < pages.length - 1,
  })),
  pageParams: pages.map((_, page) => page),
});

describe('toPostScrap', () => {
  it('maps a scrapped competition to the post card', () => {
    expect(toPostScrap(contest('31'), true)).toEqual({
      kind: 'post',
      contestId: '31',
      activityType: 'HACKATHON',
      title: '공모전 31',
      org: '서울특별시',
      deadline: '2027-01-10',
      saved: true,
    });
  });

  it('keeps a missing deadline as null', () => {
    expect(toPostScrap(contest('31', null), true).deadline).toBeNull();
  });
});

describe('toTeamScrap', () => {
  it('maps a scrapped team to the team card', () => {
    expect(toTeamScrap(team(7))).toEqual({
      kind: 'team',
      teamId: '7',
      name: '팀 7',
      contestTitle: '데이터 공모전',
      memberCount: 2,
      capacity: 4,
      closed: false,
      saved: true,
    });
  });

  it('decides closed by the status only', () => {
    expect(toTeamScrap(team(7, { status: 'CLOSED', currentMemberCount: 1 })).closed).toBe(true);
    // 정원이 차도 모집 중이면 마감이 아니에요
    expect(toTeamScrap(team(7, { currentMemberCount: 4 })).closed).toBe(false);
  });

  it('leaves the contest title empty when the server omits it', () => {
    expect(toTeamScrap(team(7, { competitionTitle: null })).contestTitle).toBe('');
  });
});

describe('toPostScraps / toTeamScraps', () => {
  it('joins the pages in order', () => {
    const posts = toPostScraps(competitionPages([contest('1'), contest('2')], [contest('3')]));
    const teams = toTeamScraps(teamPages([team(1)], [team(2), team(3)]));

    expect(posts.map((scrap) => scrap.contestId)).toEqual(['1', '2', '3']);
    expect(teams.map((scrap) => scrap.teamId)).toEqual(['1', '2', '3']);
  });

  it('keeps an item only once when it shows up on two pages', () => {
    const posts = toPostScraps(competitionPages([contest('1'), contest('2')], [contest('2')]));
    const teams = toTeamScraps(teamPages([team(1)], [team(1), team(2)]));

    expect(posts.map((scrap) => scrap.contestId)).toEqual(['1', '2']);
    expect(teams.map((scrap) => scrap.teamId)).toEqual(['1', '2']);
  });

  it('reads saved from the scrapped ids and the team scrapped flag', () => {
    const data = competitionPages([contest('1'), contest('2')]);
    data.pages[0].scrappedIds = ['2'];

    expect(toPostScraps(data).map((scrap) => scrap.saved)).toEqual([false, true]);
    expect(
      toTeamScraps(teamPages([team(1, { scrapped: false }), team(2)])).map((scrap) => scrap.saved),
    ).toEqual([false, true]);
  });

  it('gives an empty list before the first page arrives', () => {
    expect(toPostScraps(undefined)).toEqual([]);
    expect(toTeamScraps(undefined)).toEqual([]);
  });
});
