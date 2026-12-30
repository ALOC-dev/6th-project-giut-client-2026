import type { MyTeam, MyTeamApplication, ReceivedTeamApplication, TeamMember } from '@/api/team';
import type { RoleLookup } from '@/screens/contest-detail/recruitingTeam';

import {
  formatAppliedAt,
  isCompetitionOver,
  toApplicants,
  toApplicationCard,
  toAvailableCells,
  toMembers,
  toMyTeamCompetitionIds,
  toMyTeamList,
} from '../myTeamModel';

const roles: RoleLookup = new Map([
  ['BACKEND_DEVELOPER', { role: 'dev', name: '백엔드 개발자' }],
  ['UI_UX_DESIGNER', { role: 'design', name: 'UI/UX 디자이너' }],
]);

const NOW = new Date('2026-12-27T12:00:00Z').getTime();

const myTeam: MyTeam = {
  teamId: 1,
  competitionId: 10,
  leaderUserId: 12,
  name: '기웃팀',
  activityMode: 'HYBRID',
  maxMemberCount: 4,
  currentMemberCount: 2,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00Z',
  myRole: 'LEADER',
  myRoleCode: 'BACKEND_DEVELOPER',
  competitionTitle: '서울시 데이터 공모전',
  pendingApplicationCount: 3,
};

const application: MyTeamApplication = {
  applicationId: 9,
  teamId: 2,
  userId: 12,
  roleCode: 'UI_UX_DESIGNER',
  assignedRoleCode: null,
  rejectionReason: null,
  message: null,
  status: 'PENDING',
  appliedAt: '2026-12-27T11:00:00Z',
  decidedAt: null,
  answers: [
    { questionId: 2, question: '경험', answer: '있어요', displayOrder: 2 },
    { questionId: 1, question: '이유', answer: '좋아서요', displayOrder: 1 },
  ],
  weeklyAvailableHours: 10,
  meetingTimeSlots: ['EVENING', 'MORNING'],
  meetingAvailability: [
    { dayOfWeek: 'MONDAY', timeSlots: ['MORNING'] },
    { dayOfWeek: 'FRIDAY', timeSlots: ['MORNING', 'EVENING'] },
  ],
  team: {
    name: '디자인팀',
    status: 'RECRUITING',
    currentMemberCount: 1,
    maxMemberCount: 3,
    competitionId: 11,
    competitionTitle: 'ESG 공모전',
  },
};

describe('toMyTeamList', () => {
  it('puts pending applications first and maps my teams by role', () => {
    const teams = toMyTeamList(
      [myTeam, { ...myTeam, teamId: 3, myRole: 'MEMBER', status: 'ARCHIVED' }],
      [application, { ...application, applicationId: 10, status: 'REJECTED' }],
    );

    expect(teams).toEqual([
      {
        id: '2',
        teamId: 2,
        kind: 'pending',
        role: '지원 대기',
        name: '디자인팀',
        contest: 'ESG 공모전',
        filled: 1,
        total: 3,
        recruiting: true,
        applicationId: 9,
      },
      {
        id: '1',
        teamId: 1,
        kind: 'leader',
        role: '팀장',
        name: '기웃팀',
        contest: '서울시 데이터 공모전',
        filled: 2,
        total: 4,
        recruiting: true,
        newCount: 3,
      },
      expect.objectContaining({ id: '3', kind: 'ended', role: '팀원', newCount: undefined }),
    ]);
  });

  it('skips applications without a team summary or to a team I already joined', () => {
    const teams = toMyTeamList(
      [{ ...myTeam, teamId: 2 }],
      [application, { ...application, applicationId: 11, teamId: 5, team: null }],
    );

    expect(teams.map((team) => team.kind)).toEqual(['leader']);
  });
});

describe('hiding teams of finished competitions', () => {
  const otherTeam: MyTeam = { ...myTeam, teamId: 4, competitionId: 12, myRole: 'MEMBER' };

  it('collects the competitions of my teams and pending applications once', () => {
    expect(
      toMyTeamCompetitionIds(
        [myTeam, { ...myTeam, teamId: 3 }, otherTeam],
        [application, { ...application, applicationId: 10, status: 'REJECTED', team: null }],
      ),
    ).toEqual([10, 11, 12]);
  });

  it('treats a competition as over only after its deadline or when it is gone', () => {
    expect(
      isCompetitionOver(
        {
          competitionId: 10,
          found: true,
          applicationEndAt: '2026-12-27T11:59:59Z',
          deadline: null,
          title: '',
        },
        NOW,
      ),
    ).toBe(true);
    expect(
      isCompetitionOver(
        {
          competitionId: 10,
          found: true,
          applicationEndAt: '2026-12-27T12:00:01Z',
          deadline: null,
          title: '',
        },
        NOW,
      ),
    ).toBe(false);
    expect(isCompetitionOver({ competitionId: 10, found: false }, NOW)).toBe(true);
    // 마감일이 없거나, 아직 못 받았거나 받지 못한 공모전은 보여줘요
    expect(
      isCompetitionOver(
        { competitionId: 10, found: true, applicationEndAt: null, deadline: null, title: '' },
        NOW,
      ),
    ).toBe(false);
    expect(isCompetitionOver(undefined, NOW)).toBe(false);
  });

  it('drops my teams and pending applications of finished competitions', () => {
    const teams = toMyTeamList([myTeam, otherTeam], [application], new Set([10, 11]));

    expect(teams.map((team) => team.id)).toEqual(['4']);
  });
});

describe('toAvailableCells', () => {
  it('fills only the times picked for each day', () => {
    expect(
      toAvailableCells(
        ['MORNING', 'EVENING'],
        [
          { dayOfWeek: 'SUNDAY', timeSlots: ['EVENING'] },
          { dayOfWeek: 'MONDAY', timeSlots: ['MORNING', 'AFTERNOON'] },
        ],
      ),
    ).toEqual([0, 7, 20]);
  });

  it('fills every day of each picked time of day for an application without days', () => {
    expect(toAvailableCells([])).toEqual([]);
    expect(toAvailableCells(['EVENING', 'MORNING', 'MORNING'])).toEqual([
      0, 1, 2, 3, 4, 5, 6, 14, 15, 16, 17, 18, 19, 20,
    ]);
  });
});

describe('toApplicationCard', () => {
  it('builds the card with role names and ordered answers', () => {
    expect(toApplicationCard(application, '루매', roles)).toEqual({
      name: '루매',
      position: 'UI/UX 디자이너',
      field: '디자인',
      hours: 10,
      availableSlots: [0, 4, 18],
      answers: [
        { tag: '팀장 질문 1', question: '이유', answer: '좋아서요' },
        { tag: '팀장 질문 2', question: '경험', answer: '있어요' },
      ],
    });
  });

  it('falls back to the role code and keeps missing hours empty', () => {
    const card = toApplicationCard(
      {
        ...application,
        roleCode: 'NEW_ROLE',
        weeklyAvailableHours: null,
        meetingTimeSlots: [],
        meetingAvailability: [],
      },
      '루매',
      roles,
    );

    expect(card).toMatchObject({
      position: 'NEW_ROLE',
      field: '개발',
      hours: null,
      availableSlots: [],
    });
  });
});

describe('toApplicants', () => {
  it('keeps pending applications, newest first', () => {
    const received: ReceivedTeamApplication[] = [
      {
        ...application,
        applicationId: 1,
        applicantNickname: '김서연',
        appliedAt: '2026-12-26T09:00:00Z',
      },
      {
        ...application,
        applicationId: 2,
        applicantNickname: null,
        appliedAt: '2026-12-27T11:59:30Z',
      },
      { ...application, applicationId: 3, applicantNickname: '박하늘', status: 'REJECTED' },
    ];

    const applicants = toApplicants(received, roles, NOW);

    expect(
      applicants.map(({ id, name, appliedAt, roleCode, applicationId }) => ({
        id,
        name,
        appliedAt,
        roleCode,
        applicationId,
      })),
    ).toEqual([
      { id: '2', name: '지원자', appliedAt: '방금', roleCode: 'UI_UX_DESIGNER', applicationId: 2 },
      { id: '1', name: '김서연', appliedAt: '어제', roleCode: 'UI_UX_DESIGNER', applicationId: 1 },
    ]);
  });
});

describe('formatAppliedAt', () => {
  it('shows how long ago the application arrived', () => {
    expect(formatAppliedAt('2026-12-27T11:30:00Z', NOW)).toBe('30분 전');
    expect(formatAppliedAt('2026-12-27T07:00:00Z', NOW)).toBe('5시간 전');
    expect(formatAppliedAt('2026-12-20T07:00:00Z', NOW)).toMatch(/^12월 2\d일$/);
    expect(formatAppliedAt('invalid', NOW)).toBe('');
  });
});

describe('toMembers', () => {
  it('puts the leader first, marks me and hides members who left', () => {
    const member: TeamMember = {
      teamMemberId: 1,
      userId: 15,
      nickname: '이루매',
      role: 'MEMBER',
      roleCode: 'UI_UX_DESIGNER',
      roleName: 'UI/UX 디자이너',
      primaryRole: 'DESIGN',
      primaryRoleName: '디자인',
      status: 'ACTIVE',
      joinedAt: '2026-12-02T00:00:00Z',
    };

    const members = toMembers(
      [
        member,
        {
          ...member,
          teamMemberId: 2,
          userId: 12,
          nickname: '정다은',
          role: 'LEADER',
          roleName: null,
        },
        { ...member, teamMemberId: 3, userId: 20, status: 'LEFT' },
      ],
      15,
    );

    expect(members).toEqual([
      { id: '2', name: '정다은', role: '디자인', field: '디자인', isLeader: true, isMe: false },
      {
        id: '1',
        name: '이루매',
        role: 'UI/UX 디자이너',
        field: '디자인',
        isLeader: false,
        isMe: true,
      },
    ]);
  });
});
