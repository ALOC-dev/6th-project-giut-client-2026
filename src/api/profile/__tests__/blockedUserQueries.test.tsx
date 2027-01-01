import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useBlockedUsers, useUnblockUser } from '../blockedUserQueries';
import { profileKeys } from '../profileQueries';
import { getBlockedUsers, unblockUser } from '../publicProfileApi';

jest.mock('../publicProfileApi', () => ({ getBlockedUsers: jest.fn(), unblockUser: jest.fn() }));

const mockedGet = jest.mocked(getBlockedUsers);
const mockedUnblock = jest.mocked(unblockUser);

// 서버처럼 남은 사람을 두 명씩 잘라 줘요
let blockedIds: number[];
const PAGE_SIZE = 2;

let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);
const renderBlocked = () =>
  renderHook(() => ({ list: useBlockedUsers(), unblock: useUnblockUser() }), { wrapper });
type Rendered = Awaited<ReturnType<typeof renderBlocked>>;
const shownIds = ({ result }: Rendered) =>
  result.current.list.data?.pages.flatMap((page) => page.users.map((user) => user.userId));

beforeEach(() => {
  jest.clearAllMocks();
  blockedIds = [1, 2, 3, 4];
  mockedGet.mockImplementation(async (page) => ({
    users: blockedIds
      .slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
      .map((userId) => ({ userId, nickname: `user${userId}`, blockedAt: '' })),
    page,
    hasNext: blockedIds.length > (page + 1) * PAGE_SIZE,
  }));
  mockedUnblock.mockImplementation(async (userId) => {
    blockedIds = blockedIds.filter((id) => id !== userId);
    return { userId, blocked: false };
  });
  queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
});

afterEach(() => queryClient.clear());

describe('useUnblockUser', () => {
  it('해제한 사람을 빼고, 다음 페이지에서 아무도 건너뛰지 않아요', async () => {
    const view = await renderBlocked();
    await waitFor(() => expect(shownIds(view)).toEqual([1, 2]));

    await act(async () => {
      await view.result.current.unblock.mutateAsync(1);
    });
    await waitFor(() => expect(shownIds(view)).toEqual([2, 3]));

    await act(async () => {
      await view.result.current.list.fetchNextPage();
    });
    await waitFor(() => expect(shownIds(view)).toEqual([2, 3, 4]));
  });

  it('볼 수 없던 때의 프로필은 지우고 기웃허브 목록은 다시 받게 해요', async () => {
    const listKey = profileKeys.publicList({});
    queryClient.setQueryData(profileKeys.public(1), { nickname: 'old' });
    queryClient.setQueryData(listKey, { pages: [], pageParams: [] });
    const view = await renderBlocked();
    await waitFor(() => expect(shownIds(view)).toEqual([1, 2]));

    await act(async () => {
      await view.result.current.unblock.mutateAsync(1);
    });

    expect(queryClient.getQueryData(profileKeys.public(1))).toBeUndefined();
    expect(queryClient.getQueryState(listKey)?.isInvalidated).toBe(true);
  });

  it('실패하면 목록을 그대로 둬요', async () => {
    mockedUnblock.mockRejectedValue(new Error('network'));
    const view = await renderBlocked();
    await waitFor(() => expect(shownIds(view)).toEqual([1, 2]));

    await act(async () => {
      await expect(view.result.current.unblock.mutateAsync(1)).rejects.toThrow('network');
    });
    expect(shownIds(view)).toEqual([1, 2]);
  });
});
