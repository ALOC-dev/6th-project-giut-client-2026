import { apiClient } from '../../client';
import {
  acceptInvitation,
  applyTeam,
  approveApplication,
  cancelApplication,
  closeTeam,
  createTeam,
  createTeamInvitation,
  createTeamInviteLink,
  deleteTeam,
  getCompetitionTeams,
  getMyApplications,
  getMyInvitations,
  getMyTeamScraps,
  getMyTeams,
  getTeamApplications,
  getTeamDetail,
  getTeamInviteLinks,
  getTeamMembers,
  leaveTeam,
  rejectApplication,
  rejectInvitation,
  revokeTeamInviteLink,
  setTeamScrap,
  updateTeam,
} from '../teamApi';
import type { CreateTeamRequest, CreateTeamResponse, UpdateTeamRequest } from '../types';
import { subscribeScrapChange } from '../../scrapEvents';

jest.mock('../../client', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

const mockedGet = apiClient.get as jest.Mock;
const mockedPost = apiClient.post as jest.Mock;
const mockedDelete = apiClient.delete as jest.Mock;
const mockedPatch = apiClient.patch as jest.Mock;
const mockedPut = apiClient.put as jest.Mock;

const request: CreateTeamRequest = {
  competitionId: 1,
  name: '기웃 백엔드팀',
  leaderRoleCode: 'FRONTEND_DEVELOPER',
  activityMode: 'HYBRID',
  maxMemberCount: 3,
  weeklyMeetingCount: 1,
  meetingPlace: 'CAMPUS',
  collaborationTools: ['DISCORD'],
  recruitments: [{ roleCode: 'BACKEND_DEVELOPER', requiredCount: 2 }],
  applicationQuestions: [{ question: '이 팀에 지원한 이유를 알려주세요.', required: true }],
};

const response: CreateTeamResponse = {
  teamId: 7,
  competitionId: 1,
  leaderUserId: 12,
  leaderRoleCode: 'FRONTEND_DEVELOPER',
  collaborationTools: ['DISCORD'],
  name: '기웃 백엔드팀',
  status: 'RECRUITING',
  weeklyMeetingCount: 1,
  meetingPlace: 'CAMPUS',
  recruitments: [
    { recruitmentId: 1, roleCode: 'BACKEND_DEVELOPER', requiredCount: 2, filledCount: 0 },
  ],
  createdAt: '2026-09-08T10:30:00Z',
  applicationQuestions: [
    {
      questionId: 1,
      question: '이 팀에 지원한 이유를 알려주세요.',
      required: true,
      displayOrder: 1,
    },
  ],
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('createTeam', () => {
  it('posts the request and returns the response body as is', async () => {
    mockedPost.mockResolvedValue({ data: response });

    await expect(createTeam(request)).resolves.toEqual(response);
    expect(mockedPost).toHaveBeenCalledWith('/api/teams', request);
  });

  it('passes request errors through', async () => {
    const error = new Error('network');
    mockedPost.mockRejectedValue(error);

    await expect(createTeam(request)).rejects.toBe(error);
  });
});

describe('getCompetitionTeams', () => {
  it('requests the recruiting teams of a competition', async () => {
    const page = { teams: [], page: 0, size: 10, totalElements: 0, totalPages: 0, hasNext: false };
    mockedGet.mockResolvedValue({ data: page });

    await expect(getCompetitionTeams({ competitionId: 3, page: 0, size: 10 })).resolves.toEqual(
      page,
    );
    expect(mockedGet).toHaveBeenCalledWith('/api/teams', {
      params: { competitionId: 3, page: 0, size: 10 },
      signal: undefined,
    });
  });
});

describe('getTeamDetail', () => {
  it('requests a team by id', async () => {
    mockedGet.mockResolvedValue({ data: { teamId: 7 } });

    await expect(getTeamDetail(7)).resolves.toEqual({ teamId: 7 });
    expect(mockedGet).toHaveBeenCalledWith('/api/teams/7', { signal: undefined });
  });
});

describe('setTeamScrap', () => {
  it('saves a team with POST and returns the confirmed state', async () => {
    mockedPost.mockResolvedValue({ data: { teamId: 7, scrapped: true } });

    await expect(setTeamScrap(7, true)).resolves.toBe(true);
    expect(mockedPost).toHaveBeenCalledWith('/api/teams/7/scrap');
  });

  it('removes a team with DELETE', async () => {
    mockedDelete.mockResolvedValue({ data: { teamId: 7, scrapped: false } });

    await expect(setTeamScrap(7, false)).resolves.toBe(false);
    expect(mockedDelete).toHaveBeenCalledWith('/api/teams/7/scrap');
  });

  it('tells the scrap lists only when the request succeeds', async () => {
    const listener = jest.fn();
    const unsubscribe = subscribeScrapChange(listener);
    mockedPost.mockResolvedValueOnce({ data: { teamId: 7, scrapped: true } });
    mockedPost.mockRejectedValueOnce(new Error('network'));

    await setTeamScrap(7, true);
    await expect(setTeamScrap(8, true)).rejects.toThrow('network');
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith('team');
  });
});

describe('applyTeam', () => {
  it('posts the application to the team', async () => {
    const application = { applicationId: 3, teamId: 7, status: 'PENDING' };
    mockedPost.mockResolvedValue({ data: application });
    const applyRequest = {
      roleCode: 'BACKEND_DEVELOPER',
      answers: [{ questionId: 1, answer: '공공데이터를 다뤄봤어요.' }],
      weeklyAvailableHours: 10,
      meetingTimeSlots: ['EVENING' as const],
    };

    await expect(applyTeam(7, applyRequest)).resolves.toEqual(application);
    expect(mockedPost).toHaveBeenCalledWith('/api/teams/7/applications', applyRequest);
  });
});

describe('my team requests', () => {
  it('unwraps my teams, my applications, received applications and members', async () => {
    mockedGet
      .mockResolvedValueOnce({ data: { teams: [{ teamId: 1 }] } })
      .mockResolvedValueOnce({ data: { applications: [{ applicationId: 2 }] } })
      .mockResolvedValueOnce({ data: { teamId: 7, applications: [{ applicationId: 3 }] } })
      .mockResolvedValueOnce({ data: { teamId: 7, members: [{ teamMemberId: 4 }] } });

    await expect(getMyTeams()).resolves.toEqual([{ teamId: 1 }]);
    await expect(getMyApplications()).resolves.toEqual([{ applicationId: 2 }]);
    await expect(getTeamApplications(7)).resolves.toEqual([{ applicationId: 3 }]);
    await expect(getTeamMembers(7)).resolves.toEqual([{ teamMemberId: 4 }]);

    expect(mockedGet.mock.calls.map(([url]) => url)).toEqual([
      '/api/teams/me',
      '/api/teams/applications/me',
      '/api/teams/7/applications',
      '/api/teams/7/members',
    ]);
  });

  it('cancels, approves and rejects an application', async () => {
    mockedDelete.mockResolvedValue({ data: undefined });
    mockedPost.mockResolvedValue({ data: {} });

    await cancelApplication(7, 3);
    await approveApplication(7, 3, 'BACKEND_DEVELOPER');
    await rejectApplication(7, 3);

    expect(mockedDelete).toHaveBeenCalledWith('/api/teams/7/applications/3');
    expect(mockedPost).toHaveBeenNthCalledWith(1, '/api/teams/7/applications/3/approve', {
      roleCode: 'BACKEND_DEVELOPER',
    });
    expect(mockedPost).toHaveBeenNthCalledWith(2, '/api/teams/7/applications/3/reject', {});
  });
});

describe('team invite links', () => {
  it('lists, creates and revokes invite links', async () => {
    const summary = {
      inviteLinkId: 5,
      roleCode: 'UI_UX_DESIGNER',
      expiresAt: '2026-12-28T00:00:00Z',
    };
    const created = { ...summary, inviteUrl: 'https://giut.app/invite/abc' };
    mockedGet.mockResolvedValue({ data: [summary] });
    mockedPost.mockResolvedValue({ data: created });
    mockedDelete.mockResolvedValue({ data: undefined });

    await expect(getTeamInviteLinks(7)).resolves.toEqual([summary]);
    await expect(createTeamInviteLink(7, 'UI_UX_DESIGNER')).resolves.toEqual(created);
    await revokeTeamInviteLink(7, 5);

    expect(mockedGet).toHaveBeenCalledWith('/api/teams/7/invite-links', { signal: undefined });
    expect(mockedPost).toHaveBeenCalledWith('/api/teams/7/invite-links', {
      roleCode: 'UI_UX_DESIGNER',
    });
    expect(mockedDelete).toHaveBeenCalledWith('/api/teams/7/invite-links/5');
  });

  it('sends a team invitation to another user', async () => {
    mockedPost.mockResolvedValueOnce({ data: {} });

    await createTeamInvitation(7, {
      inviteeUserId: 3,
      roleCode: 'BACKEND_DEVELOPER',
      message: '같이 해요',
    });

    expect(mockedPost).toHaveBeenCalledWith('/api/teams/7/invitations', {
      inviteeUserId: 3,
      roleCode: 'BACKEND_DEVELOPER',
      message: '같이 해요',
    });
  });
});

describe('getMyTeamScraps', () => {
  it('loads my scrapped teams with the page and size', async () => {
    const signal = new AbortController().signal;
    const page = { teams: [{ teamId: 7, competitionTitle: '데이터 공모전' }], hasNext: false };
    mockedGet.mockResolvedValue({ data: page });

    await expect(getMyTeamScraps({ page: 2, size: 20 }, signal)).resolves.toEqual(page);
    expect(mockedGet).toHaveBeenCalledWith('/api/teams/scraps/me', {
      params: { page: 2, size: 20 },
      signal,
    });
  });
});

describe('closeTeam', () => {
  it('closes recruiting with PATCH and returns the updated team', async () => {
    const closed = { teamId: 7, status: 'CLOSED' };
    mockedPatch.mockResolvedValue({ data: closed });

    await expect(closeTeam(7)).resolves.toEqual(closed);
    expect(mockedPatch).toHaveBeenCalledWith('/api/teams/7/close');
  });
});

describe('updateTeam', () => {
  it('sends the edited team with PUT and returns the updated team', async () => {
    const request: UpdateTeamRequest = {
      name: '기웃팀',
      description: '함께 만들어요',
      activityMode: 'HYBRID',
      maxMemberCount: 4,
      weeklyMeetingCount: 2,
      meetingPlace: 'SEOUL',
      collaborationTools: ['DISCORD', 'NOTION'],
      leaderRoleCode: 'BACKEND',
    };
    const updated = { teamId: 7, name: '기웃팀' };
    mockedPut.mockResolvedValue({ data: updated });

    await expect(updateTeam(7, request)).resolves.toEqual(updated);
    expect(mockedPut).toHaveBeenCalledWith('/api/teams/7', request);
  });
});

describe('deleteTeam', () => {
  it('deletes the team with DELETE', async () => {
    mockedDelete.mockResolvedValue({ status: 204 });

    await expect(deleteTeam(7)).resolves.toBeUndefined();
    expect(mockedDelete).toHaveBeenCalledWith('/api/teams/7');
  });
});

describe('leaveTeam', () => {
  it('leaves the team with POST', async () => {
    mockedPost.mockResolvedValue({ status: 204 });

    await expect(leaveTeam(7)).resolves.toBeUndefined();
    expect(mockedPost).toHaveBeenCalledWith('/api/teams/7/leave');
  });
});

describe('team invitations to me', () => {
  it('gets the invitations sent to me, and accepts or rejects one', async () => {
    mockedGet.mockResolvedValue({
      data: { applications: [{ applicationId: 5, status: 'PENDING' }] },
    });
    mockedPost.mockResolvedValue({ data: {} });

    await expect(getMyInvitations()).resolves.toEqual([{ applicationId: 5, status: 'PENDING' }]);
    expect(mockedGet).toHaveBeenCalledWith('/api/teams/invitations/me', { signal: undefined });

    await acceptInvitation(7, 5);
    await rejectInvitation(7, 6);

    expect(mockedPost).toHaveBeenNthCalledWith(1, '/api/teams/7/invitations/5/accept', {});
    expect(mockedPost).toHaveBeenNthCalledWith(2, '/api/teams/7/invitations/6/reject', {});
  });
});
