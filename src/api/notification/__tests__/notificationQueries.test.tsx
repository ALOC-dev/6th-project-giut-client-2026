import { QueryClient, QueryClientProvider, type InfiniteData } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import {
  getNotifications,
  getUnreadNotificationCount,
  readAllNotifications,
  readNotification,
} from '../notificationApi';
import {
  notificationKeys,
  setTeamRequestStatus,
  useNotificationPages,
  useReadAllNotifications,
  useReadNotification,
  useUnreadNotificationCount,
} from '../notificationQueries';
import type { NotificationPage, NotificationResponse } from '../types';

jest.mock('../notificationApi', () => ({
  getNotifications: jest.fn(),
  getUnreadNotificationCount: jest.fn(),
  readNotification: jest.fn(),
  readAllNotifications: jest.fn(),
}));

const mockedGetNotifications = getNotifications as jest.Mock;
const mockedGetUnreadCount = getUnreadNotificationCount as jest.Mock;
const mockedRead = readNotification as jest.Mock;
const mockedReadAll = readAllNotifications as jest.Mock;

const notification = (id: number, read = false): NotificationResponse => ({
  id,
  type: 'SYSTEM',
  title: `알림 ${id}`,
  body: '',
  actionPath: null,
  payload: {},
  read,
  readAt: read ? '2026-12-30T00:00:00Z' : null,
  createdAt: '2026-12-31T00:00:00Z',
});

const FIRST: NotificationPage = {
  notifications: [notification(5), notification(4, true)],
  nextCursor: 4,
  hasNext: true,
};
const SECOND: NotificationPage = {
  notifications: [notification(3)],
  nextCursor: null,
  hasNext: false,
};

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

const readState = (queryClient: QueryClient) =>
  queryClient
    .getQueryData<InfiniteData<NotificationPage>>(notificationKeys.pages())
    ?.pages.flatMap((page) => page.notifications.map((item) => [item.id, item.read]));

const unreadCount = (queryClient: QueryClient) =>
  queryClient.getQueryData<number>(notificationKeys.unreadCount());

function deferred() {
  let reject!: (error: Error) => void;
  let resolve!: () => void;
  const promise = new Promise<void>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

// 두 페이지를 받아 두고, 안 읽은 수는 2개(5, 3번)인 상태로 시작해요
async function renderLoaded<T>(useMutationHook: () => T) {
  const { queryClient, wrapper } = createWrapper();
  mockedGetNotifications.mockImplementation((cursor: number | null) =>
    Promise.resolve(cursor === null ? FIRST : SECOND),
  );
  mockedGetUnreadCount.mockResolvedValue(2);

  const { result } = await renderHook(
    () => ({
      pages: useNotificationPages(),
      count: useUnreadNotificationCount(),
      mutation: useMutationHook(),
    }),
    { wrapper },
  );
  await waitFor(() => expect(result.current.pages.data).toBeDefined());
  await act(async () => {
    await result.current.pages.fetchNextPage();
  });
  await waitFor(() => expect(result.current.pages.data?.pages).toHaveLength(2));
  await waitFor(() => expect(result.current.count.data).toBe(2));
  mockedGetUnreadCount.mockClear();

  return { queryClient, result };
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  queryClients.splice(0).forEach((queryClient) => queryClient.clear());
});

describe('useNotificationPages', () => {
  it('gets the next page from the cursor and stops at the last page', async () => {
    const { result } = await renderLoaded(() => null);

    expect(mockedGetNotifications).toHaveBeenNthCalledWith(1, null, expect.any(AbortSignal));
    expect(mockedGetNotifications).toHaveBeenNthCalledWith(2, 4, expect.any(AbortSignal));
    expect(result.current.pages.hasNextPage).toBe(false);
  });
});

describe('useReadNotification', () => {
  it('shows the notification read right away and checks the count again', async () => {
    const request = deferred();
    mockedRead.mockReturnValue(request.promise);
    const { queryClient, result } = await renderLoaded(useReadNotification);
    mockedGetUnreadCount.mockResolvedValue(1);

    await act(async () => {
      result.current.mutation.mutate(3);
    });

    await waitFor(() =>
      expect(readState(queryClient)).toEqual([
        [5, false],
        [4, true],
        [3, true],
      ]),
    );
    expect(unreadCount(queryClient)).toBe(1);
    expect(mockedRead).toHaveBeenCalledWith(3);

    await act(async () => {
      request.resolve();
    });
    await waitFor(() => expect(mockedGetUnreadCount).toHaveBeenCalledTimes(1));
  });

  it('puts back only that notification when reading fails', async () => {
    const request = deferred();
    mockedRead.mockReturnValue(request.promise);
    const { queryClient, result } = await renderLoaded(useReadNotification);
    // 다시 받는 수는 끝나지 않게 해서, 되돌린 값만 보이게 해요
    mockedGetUnreadCount.mockReturnValue(new Promise(() => {}));

    await act(async () => {
      result.current.mutation.mutate(5);
    });
    await waitFor(() => expect(unreadCount(queryClient)).toBe(1));

    await act(async () => {
      request.reject(new Error('network'));
    });

    await waitFor(() => expect(result.current.mutation.isError).toBe(true));
    expect(readState(queryClient)).toEqual([
      [5, false],
      [4, true],
      [3, false],
    ]);
    expect(unreadCount(queryClient)).toBe(2);
  });

  it('keeps loading the next page when reading while it loads', async () => {
    const { queryClient, wrapper } = createWrapper();
    let resolveSecond: ((page: NotificationPage) => void) | undefined;
    mockedGetNotifications.mockImplementation((cursor: number | null) =>
      cursor === null
        ? Promise.resolve(FIRST)
        : new Promise((done) => {
            resolveSecond = done;
          }),
    );
    mockedGetUnreadCount.mockReturnValue(new Promise(() => {}));
    mockedRead.mockReturnValue(new Promise(() => {}));
    const { result } = await renderHook(
      () => ({ pages: useNotificationPages(), mutation: useReadNotification() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.pages.data).toBeDefined());

    await act(async () => {
      void result.current.pages.fetchNextPage();
    });
    await waitFor(() => expect(mockedGetNotifications).toHaveBeenCalledTimes(2));

    await act(async () => {
      result.current.mutation.mutate(5);
    });

    // 멈춘 다음 페이지 요청을 다시 보내요
    await waitFor(() => expect(mockedGetNotifications).toHaveBeenCalledTimes(3));
    expect(mockedGetNotifications).toHaveBeenLastCalledWith(4, expect.any(AbortSignal));
    // 요청이 나간 뒤 화면 상태가 바뀌기까지 틈이 있어서 기다려요
    await waitFor(() => expect(result.current.pages.isFetchingNextPage).toBe(true));

    await act(async () => {
      resolveSecond?.(SECOND);
    });

    await waitFor(() =>
      expect(readState(queryClient)).toEqual([
        [5, true],
        [4, true],
        [3, false],
      ]),
    );
  });

  it('does not lower the count for a notification that was already read', async () => {
    mockedRead.mockReturnValue(new Promise(() => {}));
    const { queryClient, result } = await renderLoaded(useReadNotification);

    await act(async () => {
      result.current.mutation.mutate(4);
    });

    await waitFor(() => expect(mockedRead).toHaveBeenCalledWith(4));
    expect(unreadCount(queryClient)).toBe(2);
  });
});

describe('useReadAllNotifications', () => {
  it('shows everything read right away', async () => {
    mockedReadAll.mockResolvedValue(undefined);
    const { queryClient, result } = await renderLoaded(useReadAllNotifications);
    mockedGetUnreadCount.mockResolvedValue(0);

    await act(async () => {
      await result.current.mutation.mutateAsync();
    });

    expect(readState(queryClient)).toEqual([
      [5, true],
      [4, true],
      [3, true],
    ]);
    expect(unreadCount(queryClient)).toBe(0);
    await waitFor(() => expect(mockedGetUnreadCount).toHaveBeenCalledTimes(1));
  });

  it('puts back only what it changed when it fails', async () => {
    const request = deferred();
    mockedReadAll.mockReturnValue(request.promise);
    const { queryClient, result } = await renderLoaded(useReadAllNotifications);
    mockedGetUnreadCount.mockReturnValue(new Promise(() => {}));

    await act(async () => {
      result.current.mutation.mutate();
    });
    await waitFor(() => expect(unreadCount(queryClient)).toBe(0));

    await act(async () => {
      request.reject(new Error('network'));
    });

    await waitFor(() => expect(result.current.mutation.isError).toBe(true));
    // 원래 읽은 4번은 읽은 채로 두고, 이번에 바꾼 5, 3번만 되돌려요
    expect(readState(queryClient)).toEqual([
      [5, false],
      [4, true],
      [3, false],
    ]);
    expect(unreadCount(queryClient)).toBe(2);
  });
});

describe('setTeamRequestStatus', () => {
  const request = (id: number, type: string, payload: Record<string, unknown>) => ({
    ...notification(id),
    type,
    payload: { ...payload, status: 'PENDING' },
  });
  const PAGE: NotificationPage = {
    notifications: [
      request(3, 'TEAM_APPLICATION_RECEIVED', { applicationId: 12 }),
      request(2, 'TEAM_APPLICATION_RECEIVED', { applicationId: 11 }),
      request(1, 'TEAM_INVITED', { invitationId: 12 }),
    ],
    nextCursor: null,
    hasNext: false,
  };
  const statuses = (queryClient: QueryClient) =>
    queryClient
      .getQueryData<InfiniteData<NotificationPage>>(notificationKeys.pages())
      ?.pages.flatMap((page) => page.notifications.map((item) => item.payload.status));

  it('changes only the card of that application or invitation', async () => {
    const { queryClient } = createWrapper();
    queryClient.setQueryData(notificationKeys.pages(), { pages: [PAGE], pageParams: [null] });

    await setTeamRequestStatus(queryClient, { kind: 'application', id: 12 }, 'REJECTED');
    expect(statuses(queryClient)).toEqual(['REJECTED', 'PENDING', 'PENDING']);

    await setTeamRequestStatus(queryClient, { kind: 'invitation', id: 12 }, 'APPROVED');
    expect(statuses(queryClient)).toEqual(['REJECTED', 'PENDING', 'APPROVED']);
  });

  it('does nothing when the notifications were never loaded', async () => {
    const { queryClient } = createWrapper();
    await setTeamRequestStatus(queryClient, { kind: 'application', id: 12 }, 'REJECTED');
    expect(statuses(queryClient)).toBeUndefined();
  });

  it('is not undone by a list requested before the answer, and loads the list again', async () => {
    const { queryClient, wrapper } = createWrapper();
    mockedGetNotifications.mockReset();
    mockedGetNotifications.mockResolvedValueOnce(PAGE);
    const { result } = await renderHook(() => useNotificationPages(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    let finishOld!: (page: NotificationPage) => void;
    mockedGetNotifications.mockReturnValueOnce(new Promise((resolve) => (finishOld = resolve)));
    const answered = {
      ...PAGE,
      notifications: PAGE.notifications.map((item) =>
        item.id === 3 ? { ...item, payload: { ...item.payload, status: 'REJECTED' } } : item,
      ),
    };
    mockedGetNotifications.mockResolvedValue(answered);
    await act(async () => void result.current.refetch());

    await act(async () => {
      await setTeamRequestStatus(queryClient, { kind: 'application', id: 12 }, 'REJECTED');
      finishOld(PAGE);
    });

    await waitFor(() => expect(mockedGetNotifications).toHaveBeenCalledTimes(3));
    expect(statuses(queryClient)).toEqual(['REJECTED', 'PENDING', 'PENDING']);
  });
});
