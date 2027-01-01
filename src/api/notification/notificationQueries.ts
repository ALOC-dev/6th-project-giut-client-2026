import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';

import {
  getNotifications,
  getUnreadNotificationCount,
  readAllNotifications,
  readNotification,
} from './notificationApi';
import type { NotificationPage, NotificationResponse, TeamRequestStatus } from './types';

export const notificationKeys = {
  all: ['notifications'] as const,
  pages: () => [...notificationKeys.all, 'pages'] as const,
  unreadCount: () => [...notificationKeys.all, 'unread-count'] as const,
};

type NotificationPages = InfiniteData<NotificationPage, number | null>;

// 내 알림 목록. 아래로 내리면 다음 페이지를 이어 받아요
export function useNotificationPages() {
  return useInfiniteQuery({
    queryKey: notificationKeys.pages(),
    queryFn: ({ pageParam, signal }) => getNotifications(pageParam, signal),
    initialPageParam: null as number | null,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
  });
}

// 종 버튼의 안 읽은 표시
export function useUnreadNotificationCount() {
  return useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: ({ signal }) => getUnreadNotificationCount(signal),
  });
}

// 받아 둔 알림 목록의 알림을 바꿔요 (바꿀 것만 고쳐서 돌려주면 돼요)
function updateNotifications(
  queryClient: QueryClient,
  change: (notification: NotificationResponse) => NotificationResponse,
) {
  queryClient.setQueryData<NotificationPages>(notificationKeys.pages(), (data) =>
    data
      ? {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            notifications: page.notifications.map(change),
          })),
        }
      : data,
  );
}

function addUnreadCount(queryClient: QueryClient, amount: number) {
  queryClient.setQueryData<number>(notificationKeys.unreadCount(), (count) =>
    count === undefined ? count : Math.max(count + amount, 0),
  );
}

function unreadIds(queryClient: QueryClient) {
  const data = queryClient.getQueryData<NotificationPages>(notificationKeys.pages());
  return new Set(
    data?.pages.flatMap((page) =>
      page.notifications.filter((item) => !item.read).map((item) => item.id),
    ) ?? [],
  );
}

// 요청 중에 받던 목록과 수가 바뀐 화면을 덮어쓰지 않게 멈춰요.
// 다음 페이지를 받던 중이었다면, 화면을 바꾼 뒤 부르는 함수로 다시 받아요
async function cancelNotificationQueries(queryClient: QueryClient) {
  const pagesQuery = queryClient.getQueryCache().find({ queryKey: notificationKeys.pages() });
  const wasFetchingNext =
    pagesQuery?.state.fetchStatus === 'fetching' &&
    pagesQuery.state.fetchMeta?.fetchMore?.direction === 'forward';
  await Promise.all([
    queryClient.cancelQueries({ queryKey: notificationKeys.pages() }),
    queryClient.cancelQueries({ queryKey: notificationKeys.unreadCount() }),
  ]);
  return () => {
    if (wasFetchingNext) {
      void pagesQuery
        .fetch(undefined, { meta: { fetchMore: { direction: 'forward' } } })
        .catch(() => {});
    }
  };
}

type TeamRequest = { kind: 'application' | 'invitation'; id: number };

// 지원이나 제안에 답하면, 받아 둔 알림의 처리 상태도 바로 바꿔요
// 알림함, 내 팀, 팀 상세 어디에서 답해도 같은 알림이 바뀌어요
export async function setTeamRequestStatus(
  queryClient: QueryClient,
  { kind, id }: TeamRequest,
  status: TeamRequestStatus,
) {
  const queryKey = notificationKeys.pages();
  const query = queryClient.getQueryCache().find({ queryKey });
  const wasFetching = query?.state.fetchStatus === 'fetching';
  // 답하기 전에 출발한 조회가 늦게 도착해서 옛 상태로 되돌리지 않게 멈춰요
  await queryClient.cancelQueries({ queryKey });

  const [type, idKey] =
    kind === 'application'
      ? ['TEAM_APPLICATION_RECEIVED', 'applicationId']
      : ['TEAM_INVITED', 'invitationId'];
  updateNotifications(queryClient, (item) =>
    item.type === type && Number(item.payload[idKey]) === id
      ? { ...item, payload: { ...item.payload, status } }
      : item,
  );
  // 멈춘 조회는 다시 받아요
  if (wasFetching) void queryClient.invalidateQueries({ queryKey });
}

// 알림 하나 읽음. 화면에 먼저 읽음으로 보여주고, 실패하면 그 알림만 되돌려요
export function useReadNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: number) => readNotification(notificationId),
    onMutate: async (notificationId) => {
      const resumeNextPage = await cancelNotificationQueries(queryClient);
      const wasUnread = unreadIds(queryClient).has(notificationId);
      if (wasUnread) {
        const readAt = new Date().toISOString();
        updateNotifications(queryClient, (item) =>
          item.id === notificationId ? { ...item, read: true, readAt } : item,
        );
        addUnreadCount(queryClient, -1);
      }
      resumeNextPage();
      return { wasUnread };
    },
    onError: (_error, notificationId, context) => {
      if (!context?.wasUnread) return;
      updateNotifications(queryClient, (item) =>
        item.id === notificationId ? { ...item, read: false, readAt: null } : item,
      );
      addUnreadCount(queryClient, 1);
    },
    // 받아 두지 않은 알림(푸시로 연 알림 등)도 있어서 수는 서버에서 다시 받아요
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() });
    },
  });
}

// 모두 읽음. 화면에 먼저 보여주고, 실패하면 이번에 읽음으로 바꾼 알림만 되돌려요
export function useReadAllNotifications() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: readAllNotifications,
    onMutate: async () => {
      const resumeNextPage = await cancelNotificationQueries(queryClient);
      const ids = unreadIds(queryClient);
      const previousCount = queryClient.getQueryData<number>(notificationKeys.unreadCount());
      const readAt = new Date().toISOString();
      updateNotifications(queryClient, (item) =>
        ids.has(item.id) ? { ...item, read: true, readAt } : item,
      );
      if (previousCount !== undefined) {
        queryClient.setQueryData(notificationKeys.unreadCount(), 0);
      }
      resumeNextPage();
      return { ids, previousCount };
    },
    onError: (_error, _variables, context) => {
      if (!context) return;
      updateNotifications(queryClient, (item) =>
        context.ids.has(item.id) ? { ...item, read: false, readAt: null } : item,
      );
      if (context.previousCount !== undefined) {
        queryClient.setQueryData(notificationKeys.unreadCount(), context.previousCount);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() });
    },
  });
}
