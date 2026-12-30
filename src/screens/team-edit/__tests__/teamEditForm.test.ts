import type { TeamDetail } from '@/api/team';
import type { RoleOptions } from '@/screens/profile-edit/roles';

import {
  isTeamEditFormComplete,
  toTeamEditForm,
  toUpdateTeamRequest,
  type TeamEditForm,
} from '../teamEditForm';

const ROLE_OPTIONS: RoleOptions = {
  dev: [
    { code: 'FRONTEND', name: '프론트엔드' },
    { code: 'BACKEND', name: '백엔드' },
  ],
  design: [{ code: 'UI_UX', name: 'UI/UX' }],
  plan: [{ code: 'PM', name: 'PM' }],
  mkt: [{ code: 'CONTENT', name: '콘텐츠' }],
};

const detailOf = (overrides: Partial<TeamDetail> = {}): TeamDetail => ({
  teamId: 7,
  competitionId: 3,
  leaderUserId: 1,
  name: '기웃 서버팀',
  activityMode: 'HYBRID',
  maxMemberCount: 4,
  currentMemberCount: 2,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00Z',
  scrapped: false,
  description: '함께 준비해요',
  weeklyMeetingCount: 2,
  meetingPlace: 'SEOUL',
  recruitments: [],
  applicationQuestions: [],
  leaderRoleCode: 'BACKEND',
  collaborationTools: ['DISCORD', 'NOTION'],
  ...overrides,
});

describe('toTeamEditForm', () => {
  it('fills the form from the team, with the leader role and its group picked', () => {
    expect(toTeamEditForm(detailOf(), ROLE_OPTIONS)).toEqual({
      name: '기웃 서버팀',
      leaderRole: { primaryKeys: ['dev'], roles: ['BACKEND'] },
      activity: {
        mode: '온·오프 혼합',
        meetings: 2,
        place: '서울 전체',
        tools: ['디스코드', '노션'],
      },
      description: '함께 준비해요',
    });
  });

  it('starts with nothing picked when the leader role is unknown or missing', () => {
    const empty = { primaryKeys: [], roles: [] };

    expect(toTeamEditForm(detailOf({ leaderRoleCode: 'GONE' }), ROLE_OPTIONS).leaderRole).toEqual(
      empty,
    );
    expect(toTeamEditForm(detailOf({ leaderRoleCode: null }), ROLE_OPTIONS).leaderRole).toEqual(
      empty,
    );
  });

  it('treats a missing description and place as empty, and caps meetings at 4', () => {
    const form = toTeamEditForm(
      detailOf({
        activityMode: 'ONLINE',
        description: null,
        meetingPlace: null,
        weeklyMeetingCount: 6,
      }),
      ROLE_OPTIONS,
    );

    expect(form.description).toBe('');
    expect(form.activity).toMatchObject({ mode: '온라인', place: null, meetings: 4 });
  });
});

describe('isTeamEditFormComplete', () => {
  const complete = toTeamEditForm(detailOf(), ROLE_OPTIONS);
  const withActivity = (activity: Partial<TeamEditForm['activity']>): TeamEditForm => ({
    ...complete,
    activity: { ...complete.activity, ...activity },
  });

  it('accepts a filled form', () => {
    expect(isTeamEditFormComplete(complete)).toBe(true);
  });

  it('needs a 2 character name and one leader role', () => {
    expect(isTeamEditFormComplete({ ...complete, name: ' 팀 ' })).toBe(false);
    expect(
      isTeamEditFormComplete({ ...complete, leaderRole: { primaryKeys: ['dev'], roles: [] } }),
    ).toBe(false);
  });

  it('needs what the activity mode asks for', () => {
    expect(isTeamEditFormComplete(withActivity({ meetings: 0 }))).toBe(false);
    expect(isTeamEditFormComplete(withActivity({ place: null }))).toBe(false);
    expect(isTeamEditFormComplete(withActivity({ tools: [] }))).toBe(false);
    expect(isTeamEditFormComplete(withActivity({ mode: '온라인', place: null }))).toBe(true);
    expect(isTeamEditFormComplete(withActivity({ mode: '오프라인', tools: [] }))).toBe(true);
  });
});

describe('toUpdateTeamRequest', () => {
  const detail = detailOf();
  const form = toTeamEditForm(detail, ROLE_OPTIONS);

  it('keeps the member limit and leaves out the leader role when it did not change', () => {
    expect(
      toUpdateTeamRequest(detail, { ...form, name: ' 새 이름 ', description: ' 소개 ' }),
    ).toEqual({
      name: '새 이름',
      description: '소개',
      activityMode: 'HYBRID',
      maxMemberCount: 4,
      weeklyMeetingCount: 2,
      meetingPlace: 'SEOUL',
      collaborationTools: ['DISCORD', 'NOTION'],
    });
  });

  it('sends the leader role only when it changed', () => {
    const request = toUpdateTeamRequest(detail, {
      ...form,
      leaderRole: { primaryKeys: ['design'], roles: ['UI_UX'] },
    });

    expect(request.leaderRoleCode).toBe('UI_UX');
  });

  it('sends only what the activity mode uses', () => {
    const online = toUpdateTeamRequest(detail, {
      ...form,
      activity: { ...form.activity, mode: '온라인' },
    });
    expect(online).not.toHaveProperty('meetingPlace');
    expect(online.collaborationTools).toEqual(['DISCORD', 'NOTION']);

    const offline = toUpdateTeamRequest(detail, {
      ...form,
      activity: { ...form.activity, mode: '오프라인' },
    });
    expect(offline).not.toHaveProperty('collaborationTools');
    expect(offline.meetingPlace).toBe('SEOUL');
  });

  it('sends an empty description so a cleared intro is saved', () => {
    expect(toUpdateTeamRequest(detail, { ...form, description: '   ' }).description).toBe('');
  });
});
