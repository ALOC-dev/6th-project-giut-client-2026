import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { notificationKeys } from '@/api/notification';
import { queryClient } from '@/api/queryClient';

import {
  handleForegroundPush,
  openNotificationHref,
  resolvePushNotification,
  toNotificationHref,
} from './foregroundPush';
import { isInAppNoticeHostActive } from './inAppNotice';
import { markNotificationRead } from './pushApi';
import { toPushData } from './pushRoutes';
import { registerForPushNotifications } from './registerPush';

// 같은 알림을 두 번 열지 않게 (앱을 켤 때 가져온 것과 리스너로 받은 것이 같을 수 있어요)
const handledResponses = new Set<string>();

// 마지막으로 받은 기기 토큰. 토큰 이벤트는 바뀌었을 때뿐 아니라 등록하며 토큰을 읽을 때마다 와요
let lastDeviceToken: string | null = null;

/** 토큰이 정말 바뀌었을 때만 true예요. 처음 온 값은 지금 하는 등록이 읽은 토큰이라 기억만 해요. */
function isTokenChanged(token: Notifications.DevicePushToken) {
  const next = JSON.stringify(token.data);
  const changed = lastDeviceToken !== null && lastDeviceToken !== next;
  lastDeviceToken = next;
  return changed;
}

/**
 * 앱을 보고 있을 때 온 푸시를 어떻게 보여줄지 정해요. 앱을 켤 때 한 번 불러요.
 * 로그인된 화면이면 시스템 배너 대신 앱 안 알림 카드를 띄워요 (알림 센터에는 남겨요).
 */
export function configurePushNotifications() {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: !isInAppNoticeHostActive(),
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/**
 * 푸시 알림을 눌렀을 때: 읽음으로 바꾸고 알림이 가리키는 화면을 열어요.
 * 알림함, 앱 안 알림 카드와 같은 화면을 열어요 (내 팀 지원자 → 내 팀 탭). 종류는 푸시 data의 type으로 알고,
 * 빠졌을 때만 알림 목록에서 찾아요.
 * 못 찾으면 푸시의 주소만 보고 열어요.
 * isActive: 종류를 찾는 사이 로그아웃했는지 확인해요. 로그아웃했으면 화면을 열지 않아요.
 */
export async function openPushNotification(
  response: Notifications.NotificationResponse,
  isActive: () => boolean = () => true,
) {
  const key = `${response.notification.request.identifier}:${response.actionIdentifier}`;
  if (handledResponses.has(key)) return;
  handledResponses.add(key);
  void Notifications.clearLastNotificationResponseAsync().catch(() => undefined);

  const { content } = response.notification.request;
  const data = toPushData(content.data);
  const { notificationId, actionPath } = data;
  if (notificationId !== null) {
    void markNotificationRead(notificationId)
      .then(() => queryClient.invalidateQueries({ queryKey: notificationKeys.all }))
      .catch(() => undefined);
  }
  const href = toNotificationHref(await resolvePushNotification(data, content), actionPath);
  if (href && isActive()) openNotificationHref(href);
}

/**
 * 로그인된 화면에서만 켜요.
 * - 앱을 켤 때(로그인 직후 포함) 푸시 토큰을 등록하고, 토큰이 바뀌면 다시 등록해요
 * - 알림을 눌러 앱이 켜졌거나, 켜진 채로 알림을 누르면 그 화면으로 가요
 * - 앱을 보고 있을 때 온 알림은 앱 안 알림 카드로 보여줘요
 */
export function usePushNotifications(enabled: boolean) {
  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;

    void registerForPushNotifications();
    const tokenSubscription = Notifications.addPushTokenListener((token) => {
      // 같은 토큰에도 다시 등록하면, 등록이 또 이벤트를 불러서 끝없이 반복돼요
      if (isTokenChanged(token)) void registerForPushNotifications({ refresh: true });
    });

    let active = true;
    // 앱이 꺼진 상태에서 알림을 눌러 켜졌으면, 그 알림을 여기서 열어요
    void Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (active && response) void openPushNotification(response, () => active);
      })
      .catch(() => undefined);
    const responseSubscription = Notifications.addNotificationResponseReceivedListener(
      (response) => void openPushNotification(response, () => active),
    );
    // 앱을 보고 있을 때 온 푸시: 종 버튼과 알림함을 새로 받고 앱 안 알림 카드를 띄워요
    const receivedSubscription = Notifications.addNotificationReceivedListener((notification) => {
      void handleForegroundPush(notification);
    });

    return () => {
      active = false;
      tokenSubscription.remove();
      responseSubscription.remove();
      receivedSubscription.remove();
    };
  }, [enabled]);
}

/** 테스트에서 처리한 알림과 토큰 기록을 지워요. */
export function resetHandledPushResponses() {
  lastDeviceToken = null;
  handledResponses.clear();
}
