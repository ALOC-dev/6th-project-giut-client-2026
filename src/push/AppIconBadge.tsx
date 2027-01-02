import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { useUnreadNotificationCount } from '@/api/notification';

/** 앱 아이콘의 숫자를 바꿔요. 0이면 없어져요. 푸시는 당분간 iOS만 써서 iOS에서만 바꿔요. */
export async function setAppIconBadge(count: number) {
  if (Platform.OS !== 'ios') return;
  // 알림 권한이 없거나 못 바꿔도 앱은 그대로 써요. 다음에 수를 받을 때 다시 맞춰요
  await Notifications.setBadgeCountAsync(count).catch(() => undefined);
}

/**
 * 앱 아이콘의 숫자를 안 읽은 알림 수에 맞춰요. 로그인된 화면에 한 번만 둬요.
 * 푸시가 오면 서버가 보낸 수로 아이콘이 바뀌는데, 알림을 읽어도 저절로 줄지 않아서 앱이 바꿔야 해요.
 */
export function AppIconBadge() {
  const { data: count, dataUpdatedAt, refetch } = useUnreadNotificationCount();

  // 앱이 뒤에 있는 동안 온 푸시나 다른 기기에서 읽은 알림을 반영하려고, 돌아올 때마다 새로 받아요
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refetch();
    });
    return () => subscription.remove();
  }, [refetch]);

  // 수가 전과 같아도 그사이 푸시가 아이콘을 바꿨을 수 있어서, 받을 때마다 다시 맞춰요
  useEffect(() => {
    if (count !== undefined) void setAppIconBadge(count);
  }, [count, dataUpdatedAt]);

  return null;
}
