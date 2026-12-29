import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from './notification';
import { createNotificationMocks } from './notificationMocks';
import type { NotificationAnswer } from './NotificationItem';

export type NotificationAnswers = Readonly<Record<number, NotificationAnswer>>;

type NotificationState = {
  notifications: AppNotification[]; // 최신순
  answers: NotificationAnswers; // 수락/거절을 마친 알림
};

export const notificationKeys = {
  all: ['notifications'] as const,
};

// 알림 목록과 읽음 상태를 한 곳(쿼리 캐시)에 둬요. 알림 화면과 종 버튼이 같이 봐요
// 아직 목업이라 다시 받지 않아요 (다시 받으면 읽은 상태가 처음으로 돌아가요)
// TODO: 알림 API를 연결하면 queryFn을 서버 요청으로 바꾸기
const createMockState = (): NotificationState => ({
  notifications: createNotificationMocks(),
  answers: {},
});

const notificationQuery = {
  queryKey: notificationKeys.all,
  queryFn: createMockState,
  initialData: createMockState, // 처음 그릴 때부터 바로 보여요
  staleTime: Infinity,
  gcTime: Infinity,
};

export function useNotifications() {
  return useQuery(notificationQuery).data;
}

// 종 버튼의 파란 점
export function useHasUnreadNotification() {
  return useQuery({
    ...notificationQuery,
    select: (state: NotificationState) => state.notifications.some((item) => !item.read),
  }).data;
}

export function useNotificationActions() {
  const queryClient = useQueryClient();
  const update = (change: (state: NotificationState) => NotificationState) =>
    queryClient.setQueryData<NotificationState>(notificationKeys.all, (state) =>
      state ? change(state) : state,
    );
  const now = () => new Date().toISOString();

  return {
    read: (notification: AppNotification) =>
      update((state) => ({
        ...state,
        notifications: markNotificationRead(state.notifications, notification.id, now()),
      })),
    readAll: () =>
      update((state) => ({
        ...state,
        notifications: markAllNotificationsRead(state.notifications, now()),
      })),
    // TODO: API 연결 때 지원 승인·거절, 초대 수락·거절 요청 보내기
    respond: (notification: AppNotification, answer: NotificationAnswer) =>
      update((state) => ({
        notifications: markNotificationRead(state.notifications, notification.id, now()),
        answers: { ...state.answers, [notification.id]: answer },
      })),
  };
}
