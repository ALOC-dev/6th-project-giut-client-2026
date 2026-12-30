import type { CompetitionTeam, TeamMember } from '@/api/team';

import { toRecruitingTeam, toRoleLookup } from '../recruitingTeam';

const roles = toRoleLookup({
  DEVELOPMENT: [
    { code: 'BACKEND_DEVELOPER', name: '백엔드 개발자' },
    { code: 'FRONTEND_DEVELOPER', name: '프론트엔드 개발자' },
  ],
  DESIGN: [{ code: 'UI_UX_DESIGNER', name: 'UI/UX 디자이너' }],
  PLANNING: [],
  MARKETING: [],
});

const summary: CompetitionTeam['summary'] = {
  teamId: 7,
  competitionId: 3,
  leaderUserId: 12,
  name: '기웃팀',
  activityMode: 'HYBRID',
  maxMemberCount: 5,
  currentMemberCount: 2,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00Z',
  scrapped: true,
};

const contest = { id: '3', deadline: '2026-12-31' };

describe('toRecruitingTeam', () => {
  it('builds members and open roles from the team detail', () => {
    const team = toRecruitingTeam(
      {
        summary,
        detail: {
          ...summary,
          description: '팀 소개',
          weeklyMeetingCount: 2,
          meetingPlace: 'SEOUL',
          leaderRoleCode: 'UI_UX_DESIGNER',
          collaborationTools: ['DISCORD'],
          applicationQuestions: [],
          recruitments: [
            { recruitmentId: 1, roleCode: 'BACKEND_DEVELOPER', requiredCount: 2, filledCount: 1 },
            { recruitmentId: 2, roleCode: 'FRONTEND_DEVELOPER', requiredCount: 1, filledCount: 0 },
          ],
        },
      },
      contest,
      roles,
    );

    expect(team).toMatchObject({
      id: '7',
      bookmarked: true,
      contestId: '3',
      name: '기웃팀',
      capacity: 5,
      closed: false,
      contestDeadline: '2026-12-31',
      description: '팀 소개',
      operationMethod: 'both',
      activityFrequency: '주 2회',
      activityPlace: '서울 전체',
      cooperationTools: ['디스코드'],
    });
    expect(team.members.map(({ role, isLeader }) => [role, isLeader])).toEqual([
      ['design', true],
      ['dev', false],
    ]);
    expect(team.recruitingRoles).toEqual([
      { role: 'dev', position: '백엔드 개발자', count: 1 },
      { role: 'dev', position: '프론트엔드 개발자', count: 1 },
    ]);
  });

  it('falls back to the summary when the detail is missing', () => {
    const team = toRecruitingTeam({ summary, detail: null }, { id: '3', deadline: null }, roles);

    expect(team.members).toHaveLength(2);
    expect(team.recruitingRoles).toEqual([]);
    expect(team.description).toBe('');
    // 접수 마감일이 없는 공모전은 가짜 날짜 대신 null (화면에서 상시)
    expect(team.contestDeadline).toBeNull();
  });

  it('marks the team as mine only when I lead it', () => {
    const team = { summary, detail: null };

    expect(toRecruitingTeam(team, contest, roles, 12).isMine).toBe(true);
    expect(toRecruitingTeam(team, contest, roles, 15).isMine).toBe(false);
    expect(toRecruitingTeam(team, contest, roles).isMine).toBe(false);
  });

  it('decides closed by the status only', () => {
    const closedButRoomLeft = { ...summary, status: 'CLOSED' as const, currentMemberCount: 1 };
    const fullButRecruiting = { ...summary, currentMemberCount: 5 };
    const pastContest = { id: '3', deadline: '2020-01-01' };

    expect(
      toRecruitingTeam({ summary: closedButRoomLeft, detail: null }, contest, roles).closed,
    ).toBe(true);
    expect(
      toRecruitingTeam({ summary: fullButRecruiting, detail: null }, contest, roles).closed,
    ).toBe(false);
    expect(toRecruitingTeam({ summary, detail: null }, pastContest, roles).closed).toBe(false);
  });

  it('shows the real members first by leader when the member list is given', () => {
    const member = (overrides: Partial<TeamMember>): TeamMember => ({
      teamMemberId: 1,
      userId: 20,
      nickname: '이서연',
      role: 'MEMBER',
      roleCode: 'UI_UX_DESIGNER',
      roleName: 'UI/UX 디자이너',
      primaryRole: 'DESIGN',
      primaryRoleName: '디자인',
      status: 'ACTIVE',
      joinedAt: '2026-12-02T00:00:00Z',
      ...overrides,
    });
    const team = toRecruitingTeam({ summary, detail: null }, contest, roles, null, [
      member({}),
      member({ teamMemberId: 2, userId: 30, nickname: '나간 팀원', status: 'LEFT' }),
      member({
        teamMemberId: 3,
        userId: 12,
        nickname: '김민재',
        role: 'LEADER',
        roleCode: 'BACKEND_DEVELOPER',
        roleName: '백엔드 개발자',
        primaryRole: 'DEVELOPMENT',
      }),
    ]);

    expect(team.members).toEqual([
      { id: '3', name: '김민재', role: 'dev', position: '백엔드 개발자', isLeader: true },
      { id: '1', name: '이서연', role: 'design', position: 'UI/UX 디자이너', isLeader: false },
    ]);
  });
});
