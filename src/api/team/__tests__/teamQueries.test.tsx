import { QueryClient, QueryClientProvider, type InfiniteData } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AxiosError, AxiosHeaders } from 'axios';
import type { ReactNode } from 'react';

import { profileKeys } from '../../profile/profileQueries';

import {
  acceptInvitation,
  acceptTeamInvite,
  approveApplication,
  cancelApplication,
  closeTeam,
  createTeam,
  deleteTeam,
  getCompetitionTeams,
  getMyTeamScraps,
  getTeamDetail,
  getMyInvitations,
  leaveTeam,
  rejectInvitation,
  setTeamScrap,
  updateTeam,
} from '../teamApi';
import {
  teamKeys,
  useAcceptTeamInvite,
  useCancelApplication,
  useCloseTeam,
  useCompetitionTeamPages,
  useCreateTeam,
  useCompetitionTeams,
  useDecideApplication,
  useDecideInvitation,
  useDeleteTeam,
  useLeaveTeam,
  useMyInvitations,
  useMyTeamScraps,
  useSetTeamScrap,
  useTeamDetail,
  useUpdateTeam,
  type CompetitionTeamPage,
  type CompetitionTeams,
} from '../teamQueries';
import type { TeamDetail, TeamPage, TeamSummary } from '../types';

jest.mock('../teamApi', () => ({
  acceptInvitation: jest.fn(),
  getMyInvitations: jest.fn(),
  rejectInvitation: jest.fn(),
  acceptTeamInvite: jest.fn(),
  approveApplication: jest.fn(),
  cancelApplication: jest.fn(),
  closeTeam: jest.fn(),
  createTeam: jest.fn(),
  getCompetitionTeams: jest.fn(),
  getMyTeamScraps: jest.fn(),
  getTeamDetail: jest.fn(),
  leaveTeam: jest.fn(),
  setTeamScrap: jest.fn(),
  updateTeam: jest.fn(),
  deleteTeam: jest.fn(),
}));

const mockedGetCompetitionTeams = getCompetitionTeams as jest.Mock;
const mockedGetTeamDetail = getTeamDetail as jest.Mock;
const mockedSetTeamScrap = setTeamScrap as jest.Mock;
const mockedCancelApplication = cancelApplication as jest.Mock;
const mockedApproveApplication = approveApplication as jest.Mock;

const apiError = (status: number) =>
  new AxiosError('failed', String(status), undefined, undefined, {
    status,
    statusText: '',
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

const summary: TeamSummary = {
  teamId: 7,
  competitionId: 3,
  leaderUserId: 12,
  name: '기웃팀',
  activityMode: 'ONLINE',
  maxMemberCount: 4,
  currentMemberCount: 1,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00Z',
  scrapped: false,
};

const pageOf = (scrapped: boolean): TeamPage => ({
  teams: [{ ...summary, scrapped }],
  page: 0,
  size: 10,
  totalElements: 1,
  totalPages: 1,
  hasNext: false,
});

const queryClients: QueryClient[] = [];

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  queryClients.push(queryClient);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

const scrappedOf = (queryClient: QueryClient) =>
  queryClient.getQueryData<CompetitionTeams>(teamKeys.competitionList(3))?.teams[0].summary
    .scrapped;

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockedGetTeamDetail.mockRejectedValue(new Error('no detail'));
});

afterEach(() => {
  queryClients.splice(0).forEach((queryClient) => queryClient.clear());
});

describe('useSetTeamScrap', () => {
  it('updates the list right away and does not refetch when no fetch is running', async () => {
    mockedGetCompetitionTeams.mockResolvedValue(pageOf(false));
    const scrap = deferred<boolean>();
    mockedSetTeamScrap.mockReturnValue(scrap.promise);
    const { queryClient, wrapper } = createWrapper();

    const { result } = await renderHook(
      () => ({ teams: useCompetitionTeams(3), scrap: useSetTeamScrap() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.teams.data).toBeDefined());
    mockedGetCompetitionTeams.mockClear();

    await act(async () => {
      result.current.scrap.mutate({ competitionId: 3, teamId: 7, scrapped: true });
    });
    await waitFor(() => expect(scrappedOf(queryClient)).toBe(true));

    await act(async () => {
      scrap.resolve(true);
    });
    await waitFor(() => expect(result.current.scrap.isSuccess).toBe(true));
    expect(mockedGetCompetitionTeams).not.toHaveBeenCalled();
  });

  it('rolls back only the toggled team when the request fails', async () => {
    mockedGetCompetitionTeams.mockResolvedValue(pageOf(false));
    mockedSetTeamScrap.mockRejectedValue(new Error('server'));
    const { queryClient, wrapper } = createWrapper();

    const { result } = await renderHook(
      () => ({ teams: useCompetitionTeams(3), scrap: useSetTeamScrap() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.teams.data).toBeDefined());

    await act(async () => {
      result.current.scrap.mutate({ competitionId: 3, teamId: 7, scrapped: true });
    });

    await waitFor(() => expect(result.current.scrap.isError).toBe(true));
    expect(scrappedOf(queryClient)).toBe(false);
  });

  it('refetches the list when a fetch that started earlier could overwrite the new state', async () => {
    mockedGetCompetitionTeams.mockResolvedValue(pageOf(false));
    const { queryClient, wrapper } = createWrapper();

    const { result } = await renderHook(
      () => ({ teams: useCompetitionTeams(3), scrap: useSetTeamScrap() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.teams.data).toBeDefined());

    const staleFetch = deferred<TeamPage>();
    mockedGetCompetitionTeams.mockReturnValueOnce(staleFetch.promise);
    await act(async () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.competitionList(3) });
    });
    expect(queryClient.isFetching({ queryKey: teamKeys.competitionList(3) })).toBe(1);

    mockedSetTeamScrap.mockResolvedValue(true);
    mockedGetCompetitionTeams.mockResolvedValue(pageOf(true));
    await act(async () => {
      await result.current.scrap.mutateAsync({ competitionId: 3, teamId: 7, scrapped: true });
    });
    await act(async () => {
      staleFetch.resolve(pageOf(false));
    });

    await waitFor(() =>
      expect(queryClient.isFetching({ queryKey: teamKeys.competitionList(3) })).toBe(0),
    );
    expect(scrappedOf(queryClient)).toBe(true);
    expect(mockedGetCompetitionTeams).toHaveBeenCalledTimes(3);
  });
});

describe('useSetTeamScrap on the team detail', () => {
  const teamDetail: TeamDetail = {
    ...summary,
    description: null,
    weeklyMeetingCount: 1,
    meetingPlace: null,
    recruitments: [],
    applicationQuestions: [],
    leaderRoleCode: null,
    collaborationTools: [],
  };
  const detailScrapped = (queryClient: QueryClient) =>
    queryClient.getQueryData<TeamDetail>(teamKeys.detail(7))?.scrapped;

  it('changes the team detail right away and keeps it after success', async () => {
    const scrap = deferred<boolean>();
    mockedSetTeamScrap.mockReturnValue(scrap.promise);
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(teamKeys.detail(7), teamDetail);

    const { result } = await renderHook(() => useSetTeamScrap(), { wrapper });
    await act(async () => {
      result.current.mutate({ competitionId: 3, teamId: 7, scrapped: true });
    });
    await waitFor(() => expect(detailScrapped(queryClient)).toBe(true));

    await act(async () => {
      scrap.resolve(true);
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(detailScrapped(queryClient)).toBe(true);
  });

  it('puts the team detail back when the request fails', async () => {
    mockedSetTeamScrap.mockRejectedValue(new Error('server'));
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(teamKeys.detail(7), teamDetail);

    const { result } = await renderHook(() => useSetTeamScrap(), { wrapper });
    await act(async () => {
      result.current.mutate({ competitionId: 3, teamId: 7, scrapped: true });
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(detailScrapped(queryClient)).toBe(false);
  });
});

describe('useCompetitionTeamPages', () => {
  const pageAt = (page: number, hasNext: boolean): TeamPage => ({
    teams: [{ ...summary, teamId: 100 + page, name: `팀 ${page}` }],
    page,
    size: 10,
    totalElements: 2,
    totalPages: 2,
    hasNext,
  });
  const pagesOf = (queryClient: QueryClient) =>
    queryClient.getQueryData<InfiniteData<CompetitionTeamPage>>(teamKeys.competitionPages(3));

  it('loads the teams page by page with their details and stops at the last page', async () => {
    mockedGetCompetitionTeams.mockImplementation(async ({ page }: { page: number }) =>
      pageAt(page, page === 0),
    );
    mockedGetTeamDetail.mockImplementation(async (teamId: number) => ({
      ...summary,
      teamId,
      recruitments: [],
    }));
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useCompetitionTeamPages(3), { wrapper });
    await waitFor(() => expect(result.current.data?.pages).toHaveLength(1));
    expect(mockedGetCompetitionTeams).toHaveBeenLastCalledWith(
      { competitionId: 3, page: 0, size: 10 },
      expect.anything(),
    );
    expect(result.current.data?.pages[0]).toMatchObject({
      page: 0,
      hasNext: true,
      totalElements: 2,
    });
    expect(result.current.data?.pages[0].teams[0].detail?.teamId).toBe(100);
    expect(result.current.hasNextPage).toBe(true);

    await act(async () => {
      await result.current.fetchNextPage();
    });
    expect(mockedGetCompetitionTeams).toHaveBeenLastCalledWith(
      { competitionId: 3, page: 1, size: 10 },
      expect.anything(),
    );
    await waitFor(() =>
      expect(result.current.data?.pages.map((page) => page.teams[0].summary.name)).toEqual([
        '팀 0',
        '팀 1',
      ]),
    );
    expect(result.current.hasNextPage).toBe(false);
  });

  it('shows a team without its details when only the detail fails', async () => {
    mockedGetCompetitionTeams.mockResolvedValue(pageAt(0, false));
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useCompetitionTeamPages(3), { wrapper });

    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(result.current.data?.pages[0].teams[0]).toMatchObject({ detail: null });
  });

  it('changes the saved state in every loaded page and puts it back on failure', async () => {
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData<InfiniteData<CompetitionTeamPage>>(teamKeys.competitionPages(3), {
      pages: [{ teams: [{ summary, detail: null }], totalElements: 1, page: 0, hasNext: false }],
      pageParams: [0],
    });
    const scrap = deferred<boolean>();
    mockedSetTeamScrap.mockReturnValue(scrap.promise);

    const { result } = await renderHook(() => useSetTeamScrap(), { wrapper });
    await act(async () => {
      result.current.mutate({ competitionId: 3, teamId: 7, scrapped: true });
    });
    await waitFor(() =>
      expect(pagesOf(queryClient)?.pages[0].teams[0].summary.scrapped).toBe(true),
    );

    mockedSetTeamScrap.mockRejectedValue(new Error('server'));
    await act(async () => {
      scrap.resolve(true);
    });
    await act(async () => {
      result.current.mutate({ competitionId: 3, teamId: 7, scrapped: false });
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    // 해제가 실패해서 저장된 상태로 돌아가요
    expect(pagesOf(queryClient)?.pages[0].teams[0].summary.scrapped).toBe(true);
  });
});

describe('useCreateTeam', () => {
  it('refreshes the recruiting teams of that contest, including the full list', async () => {
    (createTeam as jest.Mock).mockResolvedValue({ ...summary });
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(teamKeys.competitionList(3), { teams: [] });
    queryClient.setQueryData(teamKeys.competitionPages(3), { pages: [], pageParams: [] });

    const { result } = await renderHook(() => useCreateTeam(), { wrapper });
    await act(() => result.current.mutateAsync({} as never));

    for (const queryKey of [teamKeys.competitionList(3), teamKeys.competitionPages(3)]) {
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
    }
  });
});

describe('useCancelApplication', () => {
  it('refreshes my applications and teams when the application was already handled', async () => {
    mockedCancelApplication.mockRejectedValue(apiError(404));
    const { queryClient, wrapper } = createWrapper();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    const { result } = await renderHook(() => useCancelApplication(), { wrapper });
    await act(async () => {
      result.current.mutate({ teamId: 7, applicationId: 3 });
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: teamKeys.myApplications() });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: teamKeys.mine() });
  });

  it('keeps the lists when the request fails for another reason', async () => {
    mockedCancelApplication.mockRejectedValue(apiError(500));
    const { queryClient, wrapper } = createWrapper();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    const { result } = await renderHook(() => useCancelApplication(), { wrapper });
    await act(async () => {
      result.current.mutate({ teamId: 7, applicationId: 3 });
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(invalidate).not.toHaveBeenCalled();
  });
});

describe('useDecideApplication', () => {
  it('refreshes my teams when the applicant was already handled', async () => {
    mockedApproveApplication.mockRejectedValue(apiError(409));
    const { queryClient, wrapper } = createWrapper();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    const { result } = await renderHook(() => useDecideApplication(), { wrapper });
    await act(async () => {
      result.current.mutate({
        teamId: 7,
        applicationId: 3,
        roleCode: 'BACKEND_DEVELOPER',
        decision: 'approve',
      });
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: teamKeys.mine() });
  });

  it('refreshes the member count on contest team lists after approving', async () => {
    mockedApproveApplication.mockResolvedValue(undefined);
    const { queryClient, wrapper } = createWrapper();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    const { result } = await renderHook(() => useDecideApplication(), { wrapper });
    await act(async () => {
      result.current.mutate({
        teamId: 7,
        applicationId: 3,
        roleCode: 'BACKEND_DEVELOPER',
        decision: 'approve',
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: teamKeys.competitionLists() });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: teamKeys.members(7) });
  });
});

describe('useAcceptTeamInvite', () => {
  it('refreshes my profile so the collaboration count goes up', async () => {
    (acceptTeamInvite as jest.Mock).mockResolvedValue({ teamId: 7 });
    const { queryClient, wrapper } = createWrapper();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    const { result } = await renderHook(() => useAcceptTeamInvite(), { wrapper });
    await act(async () => {
      result.current.mutate({ teamId: 7, token: 'token' });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.me() });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: teamKeys.mine() });
  });
});

describe('useMyInvitations', () => {
  const mockedGetInvitations = getMyInvitations as jest.Mock;

  it('gets the invitations sent to me only when enabled', async () => {
    mockedGetInvitations.mockResolvedValue([{ applicationId: 5, teamId: 7, status: 'PENDING' }]);
    const { wrapper } = createWrapper();

    const { result, rerender } = await renderHook(
      ({ enabled }: { enabled: boolean }) => useMyInvitations({ enabled }),
      { wrapper, initialProps: { enabled: false } },
    );
    expect(mockedGetInvitations).not.toHaveBeenCalled();

    await rerender({ enabled: true });

    await waitFor(() =>
      expect(result.current.data).toEqual([{ applicationId: 5, teamId: 7, status: 'PENDING' }]),
    );
  });
});

describe('useDecideInvitation', () => {
  const mockedAccept = acceptInvitation as jest.Mock;
  const mockedReject = rejectInvitation as jest.Mock;

  it('joins the team and refreshes what changes for a new member', async () => {
    mockedAccept.mockResolvedValue(undefined);
    const { queryClient, wrapper } = createWrapper();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    const { result } = await renderHook(() => useDecideInvitation(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ teamId: 7, invitationId: 5, decision: 'accept' });
    });

    expect(mockedAccept).toHaveBeenCalledWith(7, 5);
    expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
      teamKeys.myInvitations(),
      teamKeys.mine(),
      teamKeys.members(7),
      teamKeys.detail(7),
      teamKeys.competitionLists(),
      teamKeys.myApplications(),
      profileKeys.me(),
    ]);
  });

  it('only refreshes my invitations after rejecting', async () => {
    mockedReject.mockResolvedValue(undefined);
    const { queryClient, wrapper } = createWrapper();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    const { result } = await renderHook(() => useDecideInvitation(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ teamId: 7, invitationId: 5, decision: 'reject' });
    });

    expect(mockedReject).toHaveBeenCalledWith(7, 5);
    expect(mockedAccept).not.toHaveBeenCalled();
    expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
      teamKeys.myInvitations(),
    ]);
  });

  it.each([404, 409])(
    'refreshes my invitations when the invitation was already handled (%s)',
    async (status) => {
      mockedAccept.mockRejectedValue(apiError(status));
      const { queryClient, wrapper } = createWrapper();
      const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

      const { result } = await renderHook(() => useDecideInvitation(), { wrapper });
      await act(async () => {
        result.current.mutate({ teamId: 7, invitationId: 5, decision: 'accept' });
      });

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(invalidate).toHaveBeenCalledWith({ queryKey: teamKeys.myInvitations() });
    },
  );

  it('keeps my invitations on other failures', async () => {
    mockedAccept.mockRejectedValue(apiError(500));
    const { queryClient, wrapper } = createWrapper();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    const { result } = await renderHook(() => useDecideInvitation(), { wrapper });
    await act(async () => {
      result.current.mutate({ teamId: 7, invitationId: 5, decision: 'accept' });
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(invalidate).not.toHaveBeenCalled();
  });
});

describe('useMyTeamScraps', () => {
  const mockedGetScraps = getMyTeamScraps as jest.Mock;

  it('loads my scrapped teams page by page, 20 at a time', async () => {
    mockedGetScraps
      .mockResolvedValueOnce({ ...pageOf(true), page: 0, hasNext: true })
      .mockResolvedValueOnce({ ...pageOf(true), page: 1, hasNext: false });

    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useMyTeamScraps(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockedGetScraps).toHaveBeenLastCalledWith({ page: 0, size: 20 }, expect.anything());
    expect(result.current.hasNextPage).toBe(true);

    await act(() => result.current.fetchNextPage());

    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
    expect(mockedGetScraps).toHaveBeenLastCalledWith({ page: 1, size: 20 }, expect.anything());
    expect(result.current.hasNextPage).toBe(false);
  });

  it('waits until enabled', async () => {
    const { wrapper } = createWrapper();
    const { result } = await renderHook(() => useMyTeamScraps({ enabled: false }), { wrapper });

    expect(result.current.fetchStatus).toBe('idle');
    expect(mockedGetScraps).not.toHaveBeenCalled();
  });
});

describe('useCloseTeam', () => {
  it('stores the closed team and refreshes the lists that show it', async () => {
    const closed = { ...summary, status: 'CLOSED' } as unknown as TeamDetail;
    (closeTeam as jest.Mock).mockResolvedValue(closed);
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(teamKeys.competitionList(3), { teams: [] });
    queryClient.setQueryData(teamKeys.competitionPages(3), { pages: [], pageParams: [] });
    queryClient.setQueryData(teamKeys.mine(), []);
    queryClient.setQueryData(teamKeys.scraps(), { pages: [], pageParams: [] });

    const { result } = await renderHook(() => useCloseTeam(), { wrapper });
    await act(() => result.current.mutateAsync(7));

    expect(closeTeam).toHaveBeenCalledWith(7, expect.anything());
    expect(queryClient.getQueryData(teamKeys.detail(7))).toEqual(closed);
    for (const queryKey of [
      teamKeys.competitionList(3),
      teamKeys.competitionPages(3),
      teamKeys.mine(),
      teamKeys.scraps(),
    ]) {
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
    }
  });
});

describe('useUpdateTeam', () => {
  const request = {
    name: '새 이름',
    activityMode: 'ONLINE' as const,
    maxMemberCount: 4,
    weeklyMeetingCount: 1,
    collaborationTools: ['DISCORD' as const],
  };

  it('stores the updated team and refreshes the places that show it', async () => {
    const updated = { ...summary, name: '새 이름' } as unknown as TeamDetail;
    (updateTeam as jest.Mock).mockResolvedValue(updated);
    const { queryClient, wrapper } = createWrapper();
    const keys = [
      teamKeys.members(7),
      teamKeys.competitionList(3),
      teamKeys.competitionPages(3),
      teamKeys.mine(),
      teamKeys.scraps(),
    ];
    keys.forEach((queryKey) => queryClient.setQueryData(queryKey, {}));

    const { result } = await renderHook(() => useUpdateTeam(), { wrapper });
    await act(() => result.current.mutateAsync({ teamId: 7, request }));

    expect(updateTeam).toHaveBeenCalledWith(7, request);
    expect(queryClient.getQueryData(teamKeys.detail(7))).toEqual(updated);
    for (const queryKey of keys) {
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
    }
  });

  it('keeps everything when saving fails', async () => {
    (updateTeam as jest.Mock).mockRejectedValue(apiError(409));
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(teamKeys.mine(), []);

    const { result } = await renderHook(() => useUpdateTeam(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync({ teamId: 7, request })).rejects.toThrow();
    });

    expect(queryClient.getQueryState(teamKeys.mine())?.isInvalidated).toBe(false);
  });
});

describe('useDeleteTeam', () => {
  it('refreshes the lists and my profile, without refetching the closing team detail', async () => {
    (deleteTeam as jest.Mock).mockResolvedValue(undefined);
    mockedGetTeamDetail.mockResolvedValue({ ...summary });
    const { queryClient, wrapper } = createWrapper();
    const keys = [
      teamKeys.competitionList(3),
      teamKeys.competitionPages(3),
      teamKeys.mine(),
      teamKeys.scraps(),
      profileKeys.me(),
    ];
    keys.forEach((queryKey) => queryClient.setQueryData(queryKey, {}));

    await renderHook(() => useTeamDetail(7), { wrapper });
    await waitFor(() => expect(queryClient.getQueryData(teamKeys.detail(7))).toBeDefined());
    mockedGetTeamDetail.mockClear();

    const { result } = await renderHook(() => useDeleteTeam(), { wrapper });
    await act(() => result.current.mutateAsync(7));

    expect(deleteTeam).toHaveBeenCalledWith(7, expect.anything());
    for (const queryKey of [...keys, teamKeys.detail(7)]) {
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
    }
    // 삭제된 팀을 다시 받으면 404라서 받지 않아요
    expect(mockedGetTeamDetail).not.toHaveBeenCalled();
  });
});

describe('useLeaveTeam', () => {
  it('refreshes the team, its members, my teams, and my profile counts', async () => {
    (leaveTeam as jest.Mock).mockResolvedValue(undefined);
    const { queryClient, wrapper } = createWrapper();
    const keys = [
      teamKeys.detail(7),
      teamKeys.members(7),
      teamKeys.mine(),
      teamKeys.competitionList(3),
      profileKeys.me(),
    ];
    keys.forEach((queryKey) => queryClient.setQueryData(queryKey, {}));

    const { result } = await renderHook(() => useLeaveTeam(), { wrapper });
    await act(() => result.current.mutateAsync(7));

    for (const queryKey of keys) {
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
    }
  });

  it('does not refetch the team detail that is about to close', async () => {
    (leaveTeam as jest.Mock).mockResolvedValue(undefined);
    mockedGetTeamDetail.mockResolvedValue({ ...summary });
    const { queryClient, wrapper } = createWrapper();

    await renderHook(() => useTeamDetail(7), { wrapper });
    await waitFor(() => expect(queryClient.getQueryData(teamKeys.detail(7))).toBeDefined());
    mockedGetTeamDetail.mockClear();

    const { result } = await renderHook(() => useLeaveTeam(), { wrapper });
    await act(() => result.current.mutateAsync(7));

    expect(queryClient.getQueryState(teamKeys.detail(7))?.isInvalidated).toBe(true);
    expect(mockedGetTeamDetail).not.toHaveBeenCalled();
  });

  it('keeps everything when leaving fails', async () => {
    (leaveTeam as jest.Mock).mockRejectedValue(new Error('409'));
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(teamKeys.members(7), []);

    const { result } = await renderHook(() => useLeaveTeam(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync(7)).rejects.toThrow('409');
    });

    expect(queryClient.getQueryState(teamKeys.members(7))?.isInvalidated).toBe(false);
  });
});
