import type { TeamDetail } from '@/api/team';
import type { RoleLookup } from '@/screens/contest-detail/recruitingTeam';

import {
  canApplyTeam,
  hasPendingApplication,
  toApplyQuestions,
  toApplyTeam,
  toApplyTeamRequest,
  toMeetingAvailability,
  toMeetingTimeSlots,
} from '../applyRequest';

const roles: RoleLookup = new Map([
  ['BACKEND_DEVELOPER', { role: 'dev', name: '백엔드 개발자' }],
  ['UI_UX_DESIGNER', { role: 'design', name: 'UI/UX 디자이너' }],
  ['SERVICE_PLANNER', { role: 'plan', name: '서비스 기획자' }],
]);

const detail: TeamDetail = {
  teamId: 7,
  competitionId: 1,
  leaderUserId: 12,
  name: '기웃 백엔드팀',
  activityMode: 'HYBRID',
  maxMemberCount: 4,
  currentMemberCount: 2,
  status: 'RECRUITING',
  createdAt: '2026-09-08T10:30:00Z',
  scrapped: false,
  description: null,
  weeklyMeetingCount: 1,
  meetingPlace: null,
  leaderRoleCode: 'SERVICE_PLANNER',
  collaborationTools: [],
  recruitments: [
    { recruitmentId: 1, roleCode: 'BACKEND_DEVELOPER', requiredCount: 2, filledCount: 1 },
    { recruitmentId: 2, roleCode: 'UI_UX_DESIGNER', requiredCount: 1, filledCount: 0 },
  ],
  applicationQuestions: [
    { questionId: 20, question: '경험을 알려주세요', required: false, displayOrder: 2 },
    { questionId: 10, question: '지원 이유를 알려주세요', required: true, displayOrder: 1 },
  ],
};

describe('toApplyTeam', () => {
  it('puts the leader first and makes a seat for each required member', () => {
    const team = toApplyTeam(detail, roles);

    expect(team).toEqual({
      id: '7',
      name: '기웃 백엔드팀',
      slots: [
        { id: '7-leader', role: 'plan', label: '팀장 · 기획', filled: true },
        {
          id: '1-1',
          role: 'dev',
          label: '백엔드 개발자',
          filled: true,
          roleCode: 'BACKEND_DEVELOPER',
        },
        {
          id: '1-2',
          role: 'dev',
          label: '백엔드 개발자',
          filled: false,
          roleCode: 'BACKEND_DEVELOPER',
        },
        {
          id: '2-1',
          role: 'design',
          label: 'UI/UX 디자이너',
          filled: false,
          roleCode: 'UI_UX_DESIGNER',
        },
      ],
    });
  });

  it('falls back to the role code when the role is unknown', () => {
    const team = toApplyTeam(
      {
        ...detail,
        leaderRoleCode: null,
        recruitments: [
          { recruitmentId: 3, roleCode: 'NEW_ROLE', requiredCount: 1, filledCount: 0 },
        ],
      },
      roles,
    );

    expect(team.slots[0]).toMatchObject({ role: 'dev', label: '팀장 · 개발' });
    expect(team.slots[1]).toMatchObject({ role: 'dev', label: 'NEW_ROLE', roleCode: 'NEW_ROLE' });
  });
});

describe('toApplyQuestions', () => {
  it('orders questions by display order and keeps whether they are required', () => {
    expect(toApplyQuestions(detail)).toEqual([
      { id: '10', question: '지원 이유를 알려주세요', required: true },
      { id: '20', question: '경험을 알려주세요', required: false },
    ]);
  });
});

describe('canApplyTeam', () => {
  it('allows applying only to a recruiting team with an open seat', () => {
    const team = toApplyTeam(detail, roles);
    const full = toApplyTeam(
      {
        ...detail,
        recruitments: detail.recruitments.map((item) => ({
          ...item,
          filledCount: item.requiredCount,
        })),
      },
      roles,
    );

    expect(canApplyTeam(detail, team)).toBe(true);
    expect(canApplyTeam({ ...detail, status: 'CLOSED' }, team)).toBe(false);
    expect(canApplyTeam(detail, full)).toBe(false);
  });
});

describe('hasPendingApplication', () => {
  it('finds only a waiting application to the same team', () => {
    const applications = [
      { teamId: 7, status: 'REJECTED' as const },
      { teamId: 8, status: 'PENDING' as const },
    ];

    expect(hasPendingApplication(applications, 7)).toBe(false);
    expect(hasPendingApplication(applications, 8)).toBe(true);
    expect(hasPendingApplication([], 8)).toBe(false);
  });
});

describe('toMeetingTimeSlots', () => {
  it('sends the time of day of every picked cell, without the day', () => {
    expect(toMeetingTimeSlots([])).toEqual([]);
    expect(toMeetingTimeSlots([0, 6])).toEqual(['MORNING']);
    expect(toMeetingTimeSlots([20, 7, 3])).toEqual(['MORNING', 'AFTERNOON', 'EVENING']);
  });
});

describe('toMeetingAvailability', () => {
  it('groups the picked cells by day, keeping each day its own times', () => {
    expect(toMeetingAvailability([])).toEqual([]);
    // 월 오전(0), 월 저녁(14), 수 오후(9), 일 저녁(20)
    expect(toMeetingAvailability([20, 9, 14, 0])).toEqual([
      { dayOfWeek: 'MONDAY', timeSlots: ['MORNING', 'EVENING'] },
      { dayOfWeek: 'WEDNESDAY', timeSlots: ['AFTERNOON'] },
      { dayOfWeek: 'SUNDAY', timeSlots: ['EVENING'] },
    ]);
  });
});

describe('toApplyTeamRequest', () => {
  const team = toApplyTeam(detail, roles);
  const questions = toApplyQuestions(detail);

  it('builds the request from the picked seat and trimmed answers', () => {
    const request = toApplyTeamRequest(
      {
        slotId: '2-1',
        answers: { '10': '  공공데이터를 다뤄봤어요.  ', '20': '   ' },
        hours: 15,
        availableSlots: [14, 15],
      },
      team,
      questions,
    );

    expect(request).toEqual({
      roleCode: 'UI_UX_DESIGNER',
      answers: [{ questionId: 10, answer: '공공데이터를 다뤄봤어요.' }],
      weeklyAvailableHours: 15,
      meetingTimeSlots: ['EVENING'],
      meetingAvailability: [
        { dayOfWeek: 'MONDAY', timeSlots: ['EVENING'] },
        { dayOfWeek: 'TUESDAY', timeSlots: ['EVENING'] },
      ],
    });
  });

  it('refuses a seat that is already filled or missing', () => {
    const draft = { answers: {}, hours: 5, availableSlots: [] };

    expect(() => toApplyTeamRequest({ ...draft, slotId: '1-1' }, team, questions)).toThrow();
    expect(() => toApplyTeamRequest({ ...draft, slotId: null }, team, questions)).toThrow();
  });
});
