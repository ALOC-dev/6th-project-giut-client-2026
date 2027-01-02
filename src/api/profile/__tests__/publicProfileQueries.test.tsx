import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { refreshChatUnreadRooms } from '../../chatUnreadQueries';
import { fetchPublicProfile } from '../../profileApi';
import { profileKeys } from '../profileQueries';
import { blockUser, cancelProfileRecommendation, recommendProfile } from '../publicProfileApi';
import { useBlockUser, usePublicProfile, useRecommendProfile } from '../publicProfileQueries';

jest.mock('../../chatUnreadQueries', () => ({ refreshChatUnreadRooms: jest.fn() }));
jest.mock('../../profileApi', () => ({
  fetchPublicProfile: jest.fn(),
}));
jest.mock('../publicProfileApi', () => ({
  recommendProfile: jest.fn(),
  cancelProfileRecommendation: jest.fn(),
  blockUser: jest.fn(),
}));

const mockedFetchPublicProfile = fetchPublicProfile as jest.Mock;
const mockedRecommendProfile = recommendProfile as jest.Mock;
const mockedCancelProfileRecommendation = cancelProfileRecommendation as jest.Mock;
const mockedBlockUser = blockUser as jest.Mock;

// 훅은 응답을 그대로 넘기기만 해서, 테스트에는 구분할 수 있는 값만 넣어요
const detail = { nickname: '김기웃' };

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

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  queryClients.splice(0).forEach((queryClient) => queryClient.clear());
});

describe('usePublicProfile', () => {
  it('loads the public profile of the given user', async () => {
    mockedFetchPublicProfile.mockResolvedValue(detail);
    const { queryClient, wrapper } = createWrapper();

    const { result } = await renderHook(() => usePublicProfile(7), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(detail));
    expect(mockedFetchPublicProfile).toHaveBeenCalledWith(7);
    expect(queryClient.getQueryData(profileKeys.public(7))).toEqual(detail);
  });

  it('stores each user separately', async () => {
    mockedFetchPublicProfile.mockImplementation(async (userId: number) => ({
      nickname: `user${userId}`,
    }));
    const { queryClient, wrapper } = createWrapper();

    const first = await renderHook(() => usePublicProfile(1), { wrapper });
    const second = await renderHook(() => usePublicProfile(2), { wrapper });

    await waitFor(() => expect(second.result.current.data).toEqual({ nickname: 'user2' }));
    expect(first.result.current.data).toEqual({ nickname: 'user1' });
    expect(queryClient.getQueryData(profileKeys.public(1))).toEqual({ nickname: 'user1' });
  });

  it('reports a failed request', async () => {
    mockedFetchPublicProfile.mockRejectedValue(new Error('not found'));
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => usePublicProfile(7), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useRecommendProfile', () => {
  // 추천과 관계없는 값은 그대로 남는지 보려고 nickname도 넣어요
  const notRecommended = { nickname: '김기웃', recommended: false, recommendationCount: 3 };

  it('shows the recommendation right away and then uses the server values', async () => {
    let resolveRequest: (status: object) => void = () => {};
    mockedRecommendProfile.mockImplementation(
      () => new Promise((resolve) => (resolveRequest = resolve)),
    );
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.public(7), notRecommended);

    const { result } = await renderHook(() => useRecommendProfile(7), { wrapper });
    let request: Promise<unknown> = Promise.resolve();
    await act(async () => {
      request = result.current.mutateAsync(true);
    });

    // 서버 응답 전에 이미 바뀌어 있어요
    expect(queryClient.getQueryData(profileKeys.public(7))).toEqual({
      nickname: '김기웃',
      recommended: true,
      recommendationCount: 4,
    });

    // 그사이 다른 사람도 추천해서 서버 수가 더 커요
    await act(async () => {
      resolveRequest({ userId: 7, recommended: true, recommendationCount: 5 });
      await request;
    });

    expect(mockedRecommendProfile).toHaveBeenCalledWith(7);
    expect(queryClient.getQueryData(profileKeys.public(7))).toEqual({
      nickname: '김기웃',
      recommended: true,
      recommendationCount: 5,
    });
  });

  it('cancels the recommendation', async () => {
    mockedCancelProfileRecommendation.mockResolvedValue({
      userId: 7,
      recommended: false,
      recommendationCount: 3,
    });
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.public(7), {
      ...notRecommended,
      recommended: true,
      recommendationCount: 4,
    });

    const { result } = await renderHook(() => useRecommendProfile(7), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(false);
    });

    expect(mockedCancelProfileRecommendation).toHaveBeenCalledWith(7);
    expect(queryClient.getQueryData(profileKeys.public(7))).toEqual(notRecommended);
  });

  it('puts the previous state back when the request fails', async () => {
    mockedRecommendProfile.mockRejectedValue(new Error('server'));
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.public(7), notRecommended);

    const { result } = await renderHook(() => useRecommendProfile(7), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync(true)).rejects.toThrow('server');
    });

    expect(queryClient.getQueryData(profileKeys.public(7))).toEqual(notRecommended);
  });

  it('does not let an older fetch overwrite the recommendation', async () => {
    // 누르기 전에 출발한 조회(추천 전 값)가 추천보다 늦게 도착하는 상황
    let resolveOldFetch: (detail: object) => void = () => {};
    mockedFetchPublicProfile.mockImplementation(
      () => new Promise((resolve) => (resolveOldFetch = resolve)),
    );
    mockedRecommendProfile.mockResolvedValue({
      userId: 7,
      recommended: true,
      recommendationCount: 4,
    });
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.public(7), notRecommended);

    const oldFetch = queryClient
      .fetchQuery({ queryKey: profileKeys.public(7), queryFn: () => fetchPublicProfile(7) })
      .catch(() => {});
    const { result } = await renderHook(() => useRecommendProfile(7), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(true);
    });

    await act(async () => {
      resolveOldFetch(notRecommended);
      await oldFetch;
    });

    expect(queryClient.getQueryData(profileKeys.public(7))).toEqual({
      ...notRecommended,
      recommended: true,
      recommendationCount: 4,
    });
  });
});

describe('useBlockUser', () => {
  const detail = { nickname: '김기웃' };

  it('keeps the stored profile while the screen is open and removes it when the screen closes', async () => {
    mockedBlockUser.mockResolvedValue({ userId: 7, blocked: true });
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.public(7), detail);

    const { result, unmount } = await renderHook(() => useBlockUser(7), { wrapper });
    await act(async () => {
      await result.current.mutateAsync();
    });

    // 이전 화면으로 돌아가는 동안에는 지금 화면이 그대로 보여야 해요
    expect(mockedBlockUser).toHaveBeenCalledWith(7);
    // 차단한 사람과의 채팅방은 안 읽은 수에서 빠져야 해요
    expect(refreshChatUnreadRooms).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(profileKeys.public(7))).toEqual(detail);

    await unmount();

    expect(queryClient.getQueryData(profileKeys.public(7))).toBeUndefined();
  });

  it('keeps the stored profile when blocking fails', async () => {
    mockedBlockUser.mockRejectedValue(new Error('server'));
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.public(7), detail);

    const { result, unmount } = await renderHook(() => useBlockUser(7), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toThrow('server');
    });
    await unmount();

    expect(queryClient.getQueryData(profileKeys.public(7))).toEqual(detail);
  });

  // 기웃허브 목록 한 페이지. 훅은 userId만 보고 빼서, 구분할 수 있는 값만 넣어요
  const listOf = (...userIds: number[]) => ({
    pages: [{ profiles: userIds.map((userId) => ({ userId })), page: 0, hasNext: false }],
    pageParams: [0],
  });

  it('removes the blocked user from every stored hub list and marks the lists stale', async () => {
    mockedBlockUser.mockResolvedValue({ userId: 7, blocked: true });
    const { queryClient, wrapper } = createWrapper();
    const allKey = profileKeys.publicList({});
    const designKey = profileKeys.publicList({ primaryRole: 'DESIGN' });
    queryClient.setQueryData(allKey, listOf(3, 7, 9));
    queryClient.setQueryData(designKey, listOf(7));

    const { result } = await renderHook(() => useBlockUser(7), { wrapper });
    await act(async () => {
      await result.current.mutateAsync();
    });

    expect(queryClient.getQueryData(allKey)).toEqual(listOf(3, 9));
    expect(queryClient.getQueryData(designKey)).toEqual(listOf());
    expect(queryClient.getQueryState(allKey)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(designKey)?.isInvalidated).toBe(true);
  });

  it('keeps the hub lists when blocking fails', async () => {
    mockedBlockUser.mockRejectedValue(new Error('server'));
    const { queryClient, wrapper } = createWrapper();
    const allKey = profileKeys.publicList({});
    queryClient.setQueryData(allKey, listOf(3, 7));

    const { result } = await renderHook(() => useBlockUser(7), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toThrow('server');
    });

    expect(queryClient.getQueryData(allKey)).toEqual(listOf(3, 7));
    expect(queryClient.getQueryState(allKey)?.isInvalidated).toBe(false);
  });
});
