import type { TeamRoleOptions } from '../constants';
import { toCreateTeamRequest } from '../teamRequest';
import { recruitKey, type TeamDraft } from '../useTeamDraft';

jest.mock('@/theme', () => ({
  color: {},
  role: { dev: {}, design: {}, plan: {}, mkt: {} },
}));

const roleOptions: TeamRoleOptions = {
  개발: [
    { code: 'BACKEND_DEVELOPER', name: '백엔드 개발자' },
    { code: 'FRONTEND_DEVELOPER', name: '프론트엔드 개발자' },
  ],
  디자인: [{ code: 'UI_UX_DESIGNER', name: 'UI/UX 디자이너' }],
  기획: [{ code: 'SERVICE_PLANNER', name: '서비스 기획' }],
  마케팅: [{ code: 'CONTENT_MARKETER', name: '콘텐츠 마케터' }],
};

const baseDraft: TeamDraft = {
  name: '  기웃팀  ',
  myRole: '개발',
  myPosition: 'FRONTEND_DEVELOPER',
  recruitRoles: ['디자인', '개발'],
  recruit: {
    [recruitKey('디자인', 'UI_UX_DESIGNER')]: 1,
    [recruitKey('개발', 'BACKEND_DEVELOPER')]: 2,
  },
  mode: '온·오프 혼합',
  meetings: 4,
  place: '수도권',
  tools: ['디스코드', '구글 밋'],
  description: '  팀 소개  ',
  questions: ['  지원 이유  ', ''],
};

describe('toCreateTeamRequest', () => {
  it('maps a hybrid draft to the API request', () => {
    expect(toCreateTeamRequest(baseDraft, 3, roleOptions)).toEqual({
      competitionId: 3,
      name: '기웃팀',
      description: '팀 소개',
      leaderRoleCode: 'FRONTEND_DEVELOPER',
      activityMode: 'HYBRID',
      maxMemberCount: 4,
      weeklyMeetingCount: 4,
      meetingPlace: 'METROPOLITAN_AREA',
      collaborationTools: ['DISCORD', 'GOOGLE_MEET'],
      recruitments: [
        { roleCode: 'BACKEND_DEVELOPER', requiredCount: 2 },
        { roleCode: 'UI_UX_DESIGNER', requiredCount: 1 },
      ],
      applicationQuestions: [{ question: '지원 이유', required: true }],
    });
  });

  it('omits the meeting place for online teams', () => {
    const request = toCreateTeamRequest(
      { ...baseDraft, mode: '온라인', place: null, tools: ['줌'] },
      3,
      roleOptions,
    );

    expect(request.activityMode).toBe('ONLINE');
    expect(request).not.toHaveProperty('meetingPlace');
    expect(request.collaborationTools).toEqual(['ZOOM']);
  });

  it('omits collaboration tools for offline teams', () => {
    const request = toCreateTeamRequest(
      { ...baseDraft, mode: '오프라인', place: '교내', tools: [] },
      3,
      roleOptions,
    );

    expect(request.activityMode).toBe('OFFLINE');
    expect(request.meetingPlace).toBe('CAMPUS');
    expect(request).not.toHaveProperty('collaborationTools');
  });

  it('omits an empty description', () => {
    const request = toCreateTeamRequest({ ...baseDraft, description: '   ' }, 3, roleOptions);

    expect(request).not.toHaveProperty('description');
  });

  it('throws when required selections are missing', () => {
    expect(() => toCreateTeamRequest({ ...baseDraft, myPosition: null }, 3, roleOptions)).toThrow();
    expect(() => toCreateTeamRequest({ ...baseDraft, mode: null }, 3, roleOptions)).toThrow();
  });
});
