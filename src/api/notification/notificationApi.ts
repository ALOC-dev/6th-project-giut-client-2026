import { apiClient } from '../client';

import type { NotificationPage } from './types';

const NOTIFICATIONS_PATH = '/api/notifications';

export const NOTIFICATION_PAGE_SIZE = 20;

// 내 알림 목록 (최신순). 첫 페이지는 cursor 없이 받아요
export async function getNotifications(cursor: number | null, signal?: AbortSignal) {
  const response = await apiClient.get<NotificationPage>(NOTIFICATIONS_PATH, {
    params: { cursor: cursor ?? undefined, size: NOTIFICATION_PAGE_SIZE },
    signal,
  });
  return response.data;
}

// 안 읽은 알림 수 (종 버튼 표시용). 서버는 { count: 3 } 모양으로 보내요
export async function getUnreadNotificationCount(signal?: AbortSignal) {
  const response = await apiClient.get<{ count: number }>(`${NOTIFICATIONS_PATH}/unread-count`, {
    signal,
  });
  return response.data.count;
}

// 알림 하나 읽음. 이미 읽은 알림은 서버가 처음 읽은 시각을 그대로 둬요
export async function readNotification(notificationId: number) {
  await apiClient.patch(`${NOTIFICATIONS_PATH}/${notificationId}/read`);
}

// 요청한 때까지 온 안 읽은 알림을 모두 읽음
export async function readAllNotifications() {
  await apiClient.patch(`${NOTIFICATIONS_PATH}/read-all`);
}
