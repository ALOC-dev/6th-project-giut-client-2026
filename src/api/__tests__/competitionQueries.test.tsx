import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { getClosingSoonCompetitions, type CompetitionPage } from '../competitionApi';
import { useClosingSoonCompetitions, useClosingSoonPreview } from '../competitionQueries';

jest.mock('../competitionApi', () => ({
  COMPETITION_PAGE_SIZE: 20,
  getClosingSoonCompetitions: jest.fn(),
}));

const mockedGetClosingSoon = getClosingSoonCompetitions as jest.Mock;

const pageOf = (page: number, hasNext: boolean): CompetitionPage => ({
  contests: [],
  scrappedIds: [],
  page,
  totalElements: 25,
  totalPages: 2,
  hasNext,
});

const queryClients: QueryClient[] = [];

function createWrapper() {
  // 테스트에서는 실패해도 다시 시도하지 않아요
  // gcTime을 Infinity로 두면 캐시 정리 타이머가 생기지 않아서 Jest가 기다리지 않고 끝나요
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  queryClients.push(queryClient);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return wrapper;
}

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
