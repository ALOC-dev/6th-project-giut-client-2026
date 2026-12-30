import type { CompetitionTeamPage, TeamSummary } from '@/api/team';

import { joinTeamPages } from '../recruitingTeamPages';

const summaryOf = (teamId: number): TeamSummary => ({
  teamId,
  competitionId: 3,
  leaderUserId: 1,
  name: `팀 ${teamId}`,
  activityMode: 'ONLINE',
  maxMemberCount: 4,
  currentMemberCount: 1,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00Z',
  scrapped: false,
});

const pageOf = (page: number, teamIds: number[]): CompetitionTeamPage => ({
  page,
  hasNext: true,
  totalElements: 4,
  teams: teamIds.map((teamId) => ({ summary: summaryOf(teamId), detail: null })),
});

describe('joinTeamPages', () => {
  it('joins the pages in order', () => {
    const teams = joinTeamPages([pageOf(0, [4, 3]), pageOf(1, [2, 1])]);

    expect(teams.map(({ summary }) => summary.teamId)).toEqual([4, 3, 2, 1]);
  });

  it('keeps only the first copy of a team pushed onto the next page', () => {
    // 첫 페이지를 받은 뒤 새 팀이 생겨서 3번 팀이 다음 페이지 맨 앞으로 밀린 경우
    const teams = joinTeamPages([pageOf(0, [4, 3]), pageOf(1, [3, 2])]);

    expect(teams.map(({ summary }) => summary.teamId)).toEqual([4, 3, 2]);
  });
});
