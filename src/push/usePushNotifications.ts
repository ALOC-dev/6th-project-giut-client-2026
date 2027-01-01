import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { markNotificationRead } from './pushApi';
import { toPushData, toPushHref } from './pushRoutes';
import { registerForPushNotifications } from './registerPush';

// 같은 알림을 두 번 열지 않게 (앱을 켤 때 가져온 것과 리스너로 받은 것이 같을 수 있어요)
const handledResponses = new Set<string>();

/** 앱을 보고 있을 때 온 푸시도 배너와 알림 목록에 띄워요. 앱을 켤 때 한 번 불러요. */
export function configurePushNotifications() {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** 푸시 알림을 눌렀을 때: 읽음으로 바꾸고 알림이 가리키는 화면을 열어요. */
export function openPushNotification(response: Notifications.NotificationResponse) {
  const key = `${response.notification.request.identifier}:${response.actionIdentifier}`;
  if (handledResponses.has(key)) return;
  handledResponses.add(key);

  const { notificationId, actionPath } = toPushData(response.notification.request.content.data);
  if (notificationId !== null) void markNotificationRead(notificationId).catch(() => undefined);
  const href = toPushHref(actionPath);
  if (href) router.push(href);
  void Notifications.clearLastNotificationResponseAsync().catch(() => undefined);
}

/**
 * 로그인된 화면에서만 켜요.
 * - 앱을 켤 때(로그인 직후 포함) 푸시 토큰을 등록하고, 토큰이 바뀌면 다시 등록해요
 * - 알림을 눌러 앱이 켜졌거나, 켜진 채로 알림을 누르면 그 화면으로 가요
 */
export function usePushNotifications(enabled: boolean) {
  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;

    void registerForPushNotifications();
    const tokenSubscription = Notifications.addPushTokenListener(() => {
      void registerForPushNotifications({ refresh: true });
    });

    let active = true;
    // 앱이 꺼진 상태에서 알림을 눌러 켜졌으면, 그 알림을 여기서 열어요
    void Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (active && response) openPushNotification(response);
      })
      .catch(() => undefined);
    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener(openPushNotification);

    return () => {
      active = false;
      tokenSubscription.remove();
      responseSubscription.remove();
    };
  }, [enabled]);
}

/** 테스트에서 처리한 알림 기록을 지워요. */
export function resetHandledPushResponses() {
  handledResponses.clear();
}
