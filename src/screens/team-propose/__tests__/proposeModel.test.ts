import type { MyTeam } from '@/api/team';
import type { RoleLookup } from '@/screens/contest-detail/recruitingTeam';

import {
  getProposeErrorMessage,
  pickDefaultRoleCode,
  toLeaderCompetitionIds,
  toProposableTeams,
  toProposeRoleOptions,
} from '../proposeModel';

const team = (overrides: Partial<MyTeam>): MyTeam => ({
  teamId: 1,
  competitionId: 10,
  leaderUserId: 1,
  name: '기웃',
  activityMode: 'ONLINE',
  maxMemberCount: 4,
  currentMemberCount: 1,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00',
  myRole: 'LEADER',
  myRoleCode: null,
  competitionTitle: '공모전',
  pendingApplicationCount: 0,
  ...overrides,
});

const roles: RoleLookup = new Map([
  ['BACKEND_DEVELOPER', { role: 'dev', name: '백엔드 개발자' }],
  ['UI_UX_DESIGNER', { role: 'design', name: 'UI/UX 디자이너' }],
]);

const apiError = (status: number, message?: string) => ({
  isAxiosError: true,
  response: { status, data: message ? { message } : {} },
});

describe('toProposableTeams', () => {
  it('keeps recruiting leader teams of open competitions', () => {
    const teams = [
      team({ teamId: 1 }),
      team({ teamId: 2, myRole: 'MEMBER' }),
      team({ teamId: 3, status: 'CLOSED' }),
      team({ teamId: 4, competitionId: 20 }),
    ];

    expect(toProposableTeams(teams, new Set([20])).map((item) => item.teamId)).toEqual([1]);
  });
});

describe('toLeaderCompetitionIds', () => {
  it('lists competitions of leader teams once', () => {
    const teams = [
      team({ competitionId: 30 }),
      team({ competitionId: 10 }),
      team({ competitionId: 30 }),
      team({ competitionId: 40, myRole: 'MEMBER' }),
    ];

    expect(toLeaderCompetitionIds(teams)).toEqual([10, 30]);
  });
});

describe('toProposeRoleOptions', () => {
  it('keeps roles with open seats', () => {
    const options = toProposeRoleOptions(
      [
        { recruitmentId: 1, roleCode: 'BACKEND_DEVELOPER', requiredCount: 2, filledCount: 1 },
        { recruitmentId: 2, roleCode: 'UI_UX_DESIGNER', requiredCount: 1, filledCount: 1 },
        { recruitmentId: 3, roleCode: 'UNKNOWN', requiredCount: 1, filledCount: 0 },
      ],
      roles,
    );

    expect(options).toEqual([
      { roleCode: 'BACKEND_DEVELOPER', label: '백엔드 개발자', role: 'dev', remaining: 1 },
      { roleCode: 'UNKNOWN', label: 'UNKNOWN', role: 'dev', remaining: 1 },
    ]);
  });
});

describe('pickDefaultRoleCode', () => {
  const options = [
    { roleCode: 'BACKEND_DEVELOPER', label: '백엔드', role: 'dev' as const, remaining: 1 },
    { roleCode: 'UI_UX_DESIGNER', label: '디자이너', role: 'design' as const, remaining: 1 },
  ];

  it("prefers the target's own role", () => {
    expect(pickDefaultRoleCode(options, ['PM', 'UI_UX_DESIGNER'])).toBe('UI_UX_DESIGNER');
  });

  it('falls back to the first open role', () => {
    expect(pickDefaultRoleCode(options, ['PM'])).toBe('BACKEND_DEVELOPER');
    expect(pickDefaultRoleCode([], ['PM'])).toBeNull();
  });
});

describe('getProposeErrorMessage', () => {
  it('explains known failures and falls back to the server message', () => {
    expect(getProposeErrorMessage(apiError(403))).toBe('이 팀의 팀장만 제안할 수 있어요.');
    expect(getProposeErrorMessage(apiError(404))).toContain('찾을 수 없어요');
    expect(getProposeErrorMessage(apiError(409, '이미 제안했어요'))).toBe('이미 제안했어요');
    expect(getProposeErrorMessage(apiError(500))).toBe(
      '제안을 보내지 못했어요. 잠시 후 다시 시도해주세요.',
    );
  });
});
