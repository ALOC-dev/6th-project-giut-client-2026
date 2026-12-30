import {
  QueryClient,
  QueryClientProvider,
  type InfiniteData,
  type QueryKey,
} from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { Contest } from '@/screens/contests/contest';

import {
  getClosingSoonCompetitions,
  getCompetitionSchedule,
  getTopCompetitions,
  setCompetitionScrap,
  type CompetitionPage,
} from '../competitionApi';
import { emitCompetitionChange } from '../competitionEvents';
import {
  competitionKeys,
  patchCompetitionInPages,
  useClosingSoonCompetitions,
  useClosingSoonPreview,
  useCompetitionSchedules,
  useMyCompetitionScraps,
  useRecommendedCompetitions,
  useToggleClosingSoonScrap,
  useToggleRecommendedScrap,
  useTopCompetitions,
} from '../competitionQueries';

jest.mock('../competitionApi', () => ({
  COMPETITION_PAGE_SIZE: 20,
  getClosingSoonCompetitions: jest.fn(),
  getCompetitionSchedule: jest.fn(),
  getMyCompetitionScraps: jest.fn(),
  getRecommendedCompetitions: jest.fn(),
  RECOMMENDED_PAGE_SIZE: 10,
  SCRAP_PAGE_SIZE: 20,
  getTopCompetitions: jest.fn(),
  setCompetitionScrap: jest.fn(),
}));

const mockedGetClosingSoon = getClosingSoonCompetitions as jest.Mock;
const mockedSetScrap = setCompetitionScrap as jest.Mock;

const pageOf = (page: number, hasNext: boolean): CompetitionPage => ({
  contests: [],
  scrappedIds: [],
  page,
  totalElements: 25,
  totalPages: 2,
  hasNext,
});

const queryClients: QueryClient[] = [];

function createClient() {
  // 테스트에서는 실패해도 다시 시도하지 않아요
  // gcTime을 Infinity로 두면 캐시 정리 타이머가 생기지 않아서 Jest가 기다리지 않고 끝나요
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  queryClients.push(queryClient);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

const createWrapper = () => createClient().wrapper;

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  queryClients.splice(0).forEach((queryClient) => queryClient.clear());
});

describe('useClosingSoonPreview', () => {
  it('loads only the five closest for the home banner', async () => {
    mockedGetClosingSoon.mockResolvedValue(pageOf(0, true));

    const { result } = await renderHook(() => useClosingSoonPreview(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockedGetClosingSoon).toHaveBeenCalledWith(expect.objectContaining({ size: 5 }));
  });
});

describe('useClosingSoonCompetitions', () => {
  it('loads the next page only while there is one', async () => {
    mockedGetClosingSoon
      .mockResolvedValueOnce(pageOf(0, true))
      .mockResolvedValueOnce(pageOf(1, false));

    const { result } = await renderHook(() => useClosingSoonCompetitions(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockedGetClosingSoon).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 0, size: 20 }),
    );
    expect(result.current.hasNextPage).toBe(true);

    await act(() => result.current.fetchNextPage());

    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
    expect(mockedGetClosingSoon).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, size: 20 }),
    );
    expect(result.current.hasNextPage).toBe(false);
  });
});

const contest = (id: string, scraps: number) => ({ id, scraps, views: 10 }) as Contest;
// 첫 페이지에 '1'(스크랩함), '2' / 둘째 페이지에 '3'
const pages = (): InfiniteData<CompetitionPage> => ({
  pages: [
    { ...pageOf(0, true), contests: [contest('1', 5), contest('2', 3)], scrappedIds: ['1'] },
    { ...pageOf(1, false), contests: [contest('3', 0)] },
  ],
  pageParams: [0, 1],
});

const findContest = (data: InfiniteData<CompetitionPage> | undefined, id: string) =>
  data?.pages.flatMap((page) => page.contests).find((c) => c.id === id);
const isScrapped = (data: InfiniteData<CompetitionPage> | undefined, id: string) =>
  data?.pages.some((page) => page.scrappedIds.includes(id)) ?? false;

describe('patchCompetitionInPages', () => {
  it('changes the scrap and its count only when the state really changes', () => {
    const scrapped = patchCompetitionInPages(pages(), '2', { scrapped: true });
    expect(isScrapped(scrapped, '2')).toBe(true);
    expect(findContest(scrapped, '2')?.scraps).toBe(4);

    // 같은 변경이 또 와도(예: 성공 알림) 수는 그대로
    const again = patchCompetitionInPages(scrapped, '2', { scrapped: true });
    expect(findContest(again, '2')?.scraps).toBe(4);

    const unscrapped = patchCompetitionInPages(pages(), '1', { scrapped: false });
    expect(isScrapped(unscrapped, '1')).toBe(false);
    expect(findContest(unscrapped, '1')?.scraps).toBe(4);
  });

  it('takes the counts from another screen as they are', () => {
    const data = patchCompetitionInPages(pages(), '3', { views: 99, scraps: 7 });

    expect(findContest(data, '3')).toMatchObject({ views: 99, scraps: 7 });
  });
});

describe('useToggleClosingSoonScrap', () => {
  async function setup() {
    const { queryClient, wrapper } = createClient();
    queryClient.setQueryData(competitionKeys.closingSoonList(), pages());
    const onFail = jest.fn();
    const { result } = await renderHook(() => useToggleClosingSoonScrap(onFail), { wrapper });
    const data = () =>
      queryClient.getQueryData<InfiniteData<CompetitionPage>>(competitionKeys.closingSoonList());
    return { toggle: result.current, onFail, data };
  }

  it('shows the scrap right away and keeps it when saved', async () => {
    mockedSetScrap.mockResolvedValue(true);
    const { toggle, onFail, data } = await setup();

    await act(async () => toggle('2', true));

    expect(isScrapped(data(), '2')).toBe(true);
    expect(findContest(data(), '2')?.scraps).toBe(4);
    await waitFor(() => expect(mockedSetScrap).toHaveBeenCalledWith('2', true));
    expect(onFail).not.toHaveBeenCalled();
  });

  it('puts it back and tells when saving fails', async () => {
    mockedSetScrap.mockRejectedValue(new Error('500'));
    const { toggle, onFail, data } = await setup();

    await act(async () => toggle('2', true));

    await waitFor(() => expect(onFail).toHaveBeenCalledWith(true));
    expect(isScrapped(data(), '2')).toBe(false);
    expect(findContest(data(), '2')?.scraps).toBe(3);
  });

  it('sends taps on the same contest in order and follows the last one', async () => {
    let finishFirst: (value: boolean) => void = () => {};
    mockedSetScrap
      .mockImplementationOnce(() => new Promise((resolve) => (finishFirst = resolve)))
      .mockResolvedValueOnce(false);
    const { toggle, data } = await setup();

    await act(async () => {
      toggle('2', true);
      toggle('2', false);
    });
    // 첫 요청이 끝나기 전에는 둘째 요청을 보내지 않아요
    expect(mockedSetScrap).toHaveBeenCalledTimes(1);

    // 첫 요청의 성공 알림이 와도, 다시 누른 상태(해제)를 되돌리지 않아요
    await act(async () => {
      emitCompetitionChange('2', { scrapped: true });
      finishFirst(true);
    });

    await waitFor(() => expect(mockedSetScrap).toHaveBeenLastCalledWith('2', false));
    expect(isScrapped(data(), '2')).toBe(false);
    expect(findContest(data(), '2')?.scraps).toBe(3);
  });

  it('follows a scrap changed on another screen', async () => {
    const { data } = await setup();

    await act(async () => emitCompetitionChange('3', { scrapped: true }));

    expect(isScrapped(data(), '3')).toBe(true);
    expect(findContest(data(), '3')?.scraps).toBe(1);
  });
});

describe('useTopCompetitions', () => {
  it('loads the top five for the search screen', async () => {
    (getTopCompetitions as jest.Mock).mockResolvedValue([contest('1', 0)]);

    const { result } = await renderHook(() => useTopCompetitions(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([contest('1', 0)]);
  });
});

describe('useCompetitionSchedules', () => {
  it('maps the deadlines by competition and keeps the same result between renders', async () => {
    jest.mocked(getCompetitionSchedule).mockImplementation(async (competitionId: number) =>
      competitionId === 10
        ? {
            competitionId,
            found: true,
            applicationEndAt: '2026-12-31T14:59:59Z',
            deadline: '2026-12-31',
            title: '공모전',
          }
        : { competitionId, found: false },
    );

    const { result, rerender } = await renderHook(() => useCompetitionSchedules([10, 20]), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.settled).toBe(true));
    expect(result.current.schedules.get(10)).toMatchObject({ found: true });
    expect(result.current.schedules.get(20)).toMatchObject({ found: false });

    const before = result.current;
    await rerender({});
    expect(result.current).toBe(before);
  });
});

describe('useMyCompetitionScraps', () => {
  const mockedGetScraps = jest.requireMock('../competitionApi').getMyCompetitionScraps as jest.Mock;

  it('loads my scraps page by page', async () => {
    mockedGetScraps.mockResolvedValueOnce(pageOf(0, true)).mockResolvedValueOnce(pageOf(1, false));

    const { result } = await renderHook(() => useMyCompetitionScraps(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockedGetScraps).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 0, size: 20 }),
    );
    expect(result.current.hasNextPage).toBe(true);

    await act(() => result.current.fetchNextPage());

    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
    expect(mockedGetScraps).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, size: 20 }),
    );
    expect(result.current.hasNextPage).toBe(false);
  });

  it('waits until enabled', async () => {
    const { result } = await renderHook(() => useMyCompetitionScraps({ enabled: false }), {
      wrapper: createWrapper(),
    });

    expect(result.current.fetchStatus).toBe('idle');
    expect(mockedGetScraps).not.toHaveBeenCalled();
  });
});

describe('useRecommendedCompetitions', () => {
  const mockedGetRecommended = jest.requireMock('../competitionApi')
    .getRecommendedCompetitions as jest.Mock;

  it('loads recommended competitions page by page', async () => {
    mockedGetRecommended
      .mockResolvedValueOnce(pageOf(0, true))
      .mockResolvedValueOnce(pageOf(1, false));

    const { result } = await renderHook(() => useRecommendedCompetitions(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockedGetRecommended).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 0, size: 10 }),
    );
    expect(result.current.hasNextPage).toBe(true);

    await act(() => result.current.fetchNextPage());

    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
    expect(mockedGetRecommended).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, size: 10 }),
    );
    expect(result.current.hasNextPage).toBe(false);
  });
});

describe('useToggleRecommendedScrap', () => {
  async function setup() {
    const { queryClient, wrapper } = createClient();
    queryClient.setQueryData(competitionKeys.recommended(), pages());
    queryClient.setQueryData(competitionKeys.closingSoonList(), pages());
    const onFail = jest.fn();
    const { result } = await renderHook(() => useToggleRecommendedScrap(onFail), { wrapper });
    const data = (key: QueryKey = competitionKeys.recommended()) =>
      queryClient.getQueryData<InfiniteData<CompetitionPage>>(key);
    return { toggle: result.current, onFail, data };
  }

  it('changes only the recommended list and keeps it when saved', async () => {
    mockedSetScrap.mockResolvedValue(true);
    const { toggle, onFail, data } = await setup();

    await act(async () => toggle('2', true));

    expect(isScrapped(data(), '2')).toBe(true);
    expect(findContest(data(), '2')?.scraps).toBe(4);
    expect(isScrapped(data(competitionKeys.closingSoonList()), '2')).toBe(false);
    await waitFor(() => expect(mockedSetScrap).toHaveBeenCalledWith('2', true));
    expect(onFail).not.toHaveBeenCalled();
  });

  it('puts it back and tells when saving fails', async () => {
    mockedSetScrap.mockRejectedValue(new Error('500'));
    const { toggle, onFail, data } = await setup();

    await act(async () => toggle('1', false));

    await waitFor(() => expect(onFail).toHaveBeenCalledWith(false));
    expect(isScrapped(data(), '1')).toBe(true);
    expect(findContest(data(), '1')?.scraps).toBe(5);
  });

  it('follows a scrap changed on another screen', async () => {
    const { data } = await setup();

    await act(async () => emitCompetitionChange('3', { scrapped: true }));

    expect(isScrapped(data(), '3')).toBe(true);
  });
});
