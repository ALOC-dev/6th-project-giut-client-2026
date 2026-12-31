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

// 서버는 { 이름: 숫자 } 모양으로 보내는데 이름이 문서에 없어서, 들어 있는 숫자를 꺼내 써요
function toCount(data: unknown) {
  if (typeof data === 'number') return data;
  if (data && typeof data === 'object') {
    const count = Object.values(data).find((value) => typeof value === 'number');
    if (typeof count === 'number') return count;
  }
  return 0;
}

// 안 읽은 알림 수 (종 버튼 표시용)
export async function getUnreadNotificationCount(signal?: AbortSignal) {
  const response = await apiClient.get<unknown>(`${NOTIFICATIONS_PATH}/unread-count`, { signal });
  return toCount(response.data);
}

// 알림 하나 읽음. 이미 읽은 알림은 서버가 처음 읽은 시각을 그대로 둬요
export async function readNotification(notificationId: number) {
  await apiClient.patch(`${NOTIFICATIONS_PATH}/${notificationId}/read`);
}

// 요청한 때까지 온 안 읽은 알림을 모두 읽음
export async function readAllNotifications() {
  await apiClient.patch(`${NOTIFICATIONS_PATH}/read-all`);
}
