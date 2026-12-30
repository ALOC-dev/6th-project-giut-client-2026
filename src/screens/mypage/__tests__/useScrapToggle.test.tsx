import { QueryClient, QueryClientProvider, type InfiniteData } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { competitionKeys, setCompetitionScrap, type CompetitionPage } from '@/api';
import { setTeamScrap, teamKeys, type TeamPage, type TeamSummary } from '@/api/team';
import type { Contest } from '@/screens/contests/contest';

import { toPostScraps, toTeamScraps } from '../scrap';
import { useScrapToggle } from '../useScrapToggle';

jest.mock('@/api', () => ({ ...jest.requireActual('@/api'), setCompetitionScrap: jest.fn() }));
jest.mock('@/api/team', () => ({ ...jest.requireActual('@/api/team'), setTeamScrap: jest.fn() }));

const mockedSetCompetitionScrap = setCompetitionScrap as jest.Mock;
const mockedSetTeamScrap = setTeamScrap as jest.Mock;

const contest: Contest = {
  id: '31',
  org: '서울특별시',
  title: '공모전 31',
  deadline: '2027-01-10',
  category: 'AI_DATA',
  activityType: 'HACKATHON',
  status: 'OPEN',
  teamCount: 2,
  views: 10,
  scraps: 3,
  activityFrom: null,
  activityTo: null,
};

const team: TeamSummary = {
  teamId: 7,
  competitionId: 3,
  leaderUserId: 12,
  name: '기웃팀',
  activityMode: 'ONLINE',
  maxMemberCount: 4,
  currentMemberCount: 2,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00Z',
  scrapped: true,
  competitionTitle: '데이터 공모전',
};

const postData: InfiniteData<CompetitionPage> = {
  pages: [
    {
      contests: [contest],
      scrappedIds: ['31'],
      page: 0,
      totalElements: 1,
      totalPages: 1,
      hasNext: false,
    },
  ],
  pageParams: [0],
};

const teamData: InfiniteData<TeamPage> = {
  pages: [{ teams: [team], page: 0, size: 20, totalElements: 1, totalPages: 1, hasNext: false }],
  pageParams: [0],
};

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  queryClient.setQueryData(competitionKeys.scraps(), postData);
  queryClient.setQueryData(teamKeys.scraps(), teamData);
  const onFail = jest.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const postSaved = () => toPostScraps(queryClient.getQueryData(competitionKeys.scraps()))[0].saved;
  const teamSaved = () => toTeamScraps(queryClient.getQueryData(teamKeys.scraps()))[0].saved;
  return { queryClient, onFail, wrapper, postSaved, teamSaved };
}

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

beforeEach(() => {
  mockedSetCompetitionScrap.mockReset();
  mockedSetTeamScrap.mockReset();
});

describe('useScrapToggle', () => {
  it('unsaves a post right away and keeps the card in the list', async () => {
    const request = deferred<boolean>();
    mockedSetCompetitionScrap.mockReturnValue(request.promise);
    const { onFail, wrapper, postSaved } = setup();
    const { result } = await renderHook(() => useScrapToggle(onFail), { wrapper });

    await act(async () => result.current(toPostScraps(postData)[0]));
    expect(postSaved()).toBe(false);
    expect(mockedSetCompetitionScrap).toHaveBeenCalledWith('31', false);

    await act(async () => request.resolve(false));
    expect(postSaved()).toBe(false);
    expect(toPostScraps(postData)).toHaveLength(1);
    expect(onFail).not.toHaveBeenCalled();
  });

  it('puts a team back and reports when the request fails', async () => {
    mockedSetTeamScrap.mockRejectedValue(new Error('network'));
    const { onFail, wrapper, teamSaved } = setup();
    const { result } = await renderHook(() => useScrapToggle(onFail), { wrapper });
    const scrap = toTeamScraps(teamData)[0];

    await act(async () => result.current(scrap));

    await waitFor(() => expect(onFail).toHaveBeenCalledWith(scrap, false));
    expect(mockedSetTeamScrap).toHaveBeenCalledWith(7, false);
    expect(teamSaved()).toBe(true);
  });

  it('sends quick taps in order and follows the last one', async () => {
    const first = deferred<boolean>();
    mockedSetTeamScrap.mockReturnValueOnce(first.promise).mockResolvedValueOnce(true);
    const { onFail, wrapper, teamSaved } = setup();
    const { result } = await renderHook(() => useScrapToggle(onFail), { wrapper });
    const scrap = toTeamScraps(teamData)[0];

    // 캐시가 바뀌기 전의 카드로 두 번 눌러도 해제 -> 다시 스크랩으로 이어져요
    await act(async () => {
      result.current(scrap);
      result.current(scrap);
    });
    expect(mockedSetTeamScrap).toHaveBeenCalledTimes(1);

    await act(async () => first.reject(new Error('network')));

    await waitFor(() => expect(mockedSetTeamScrap).toHaveBeenCalledTimes(2));
    expect(mockedSetTeamScrap.mock.calls).toEqual([
      [7, false],
      [7, true],
    ]);
    await waitFor(() => expect(teamSaved()).toBe(true));
    expect(onFail).not.toHaveBeenCalled();
  });
});
