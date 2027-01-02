import type * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';

import { refreshAllChatUnread } from '@/api/chatUnreadQueries';
import { getNotifications, notificationKeys, readNotification } from '@/api/notification';
import { queryClient } from '@/api/queryClient';
import type { AppNotification } from '@/screens/notification/notification';
import { getNotificationTarget } from '@/screens/notification/notificationTarget';

import {
  dismissInAppNotice,
  getVisiblePath,
  isInAppNoticeHostActive,
  showInAppNotice,
  type InAppNotice,
} from './inAppNotice';
import { toPushData, toPushHref, type PushData } from './pushRoutes';

// 푸시에 종류가 없어 목록에서 찾을 때 기다리는 시간. 넘으면 푸시에 온 제목과 내용만으로 띄워요
export const NOTICE_LOOKUP_TIMEOUT_MS = 1_500;

const NOTIFICATIONS_PATH = '/notifications';

// 앱을 보는 중에는 카드를 띄우지 않는 알림. 급하지 않아서 종 버튼과 알림 센터로만 알려요
const QUIET_TYPES: readonly string[] = ['COMPETITION_DEADLINE_SOON'];

// 앱을 보는 중에 온 푸시의 순번과, 마지막으로 카드를 띄운 푸시의 순번.
// 조회가 늦게 끝난 옛 푸시가 더 새 카드를 덮지 않게 써요
let latestPush = 0;
let shownPush = 0;

/**
 * 푸시 data에 종류가 빠졌을 때, 그 알림을 목록 첫 페이지에서 찾아요.
 * 못 받거나(느린 인터넷, 오류) 첫 페이지에 없으면 null이에요.
 */
export async function findNotification(notificationId: number | null) {
  if (notificationId === null) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NOTICE_LOOKUP_TIMEOUT_MS);
  try {
    const page = await getNotifications(null, controller.signal);
    return page.notifications.find((item) => item.id === notificationId) ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 푸시에 온 알림. 푸시 data에 종류(type)가 있으면 목록을 받지 않고 바로 만들어요.
 * 종류가 없을 때만 목록 첫 페이지에서 찾아요 (lookup이 false면 찾지 않고 null이에요).
 */
export async function resolvePushNotification(
  data: PushData,
  text: { title?: string | null; body?: string | null },
  { lookup = true } = {},
): Promise<AppNotification | null> {
  if (data.type) {
    return {
      id: data.notificationId ?? 0,
      type: data.type,
      title: text.title ?? '',
      body: text.body ?? '',
      actionPath: data.actionPath,
      payload: data.payload ?? {},
      read: false,
      readAt: null,
      createdAt: '',
    };
  }
  return lookup ? findNotification(data.notificationId) : null;
}

// 알림 id가 없을 때 focus로 쓰는 값. 누를 때마다 달라서 같은 팀도 다시 열려요
let focusWithoutId = 0;

/**
 * 알림을 눌렀을 때 열 화면. 알림함과 같은 기준이에요 (내 팀 지원자 → 내 팀 탭의 그 팀).
 * 알림함이 모르는 곳(채팅, 공지의 주소)은 푸시와 같은 기준으로 옮겨요.
 */
export function toNotificationHref(
  notification: AppNotification | null,
  actionPath: string | null,
): Href | null {
  const target = notification ? getNotificationTarget(notification) : null;
  if (notification && target?.screen === 'myTeam') {
    // focus는 같은 팀 알림을 다시 눌러도 그 팀이 열리게 하는 값이에요 (알림함과 같아요)
    // 푸시에 알림 id가 빠졌으면(0) 매번 다른 값을 써요
    const focus = notification.id > 0 ? String(notification.id) : `push-${++focusWithoutId}`;
    return { pathname: '/team', params: { teamId: target.teamId, focus } };
  }
  if (target?.screen === 'team') return { pathname: '/team/[id]', params: { id: target.teamId } };
  if (target?.screen === 'contest') {
    return { pathname: '/contest/[id]', params: { id: target.contestId } };
  }
  return toPushHref(notification?.actionPath ?? actionPath);
}

/** 화면 주소(usePathname과 같은 모양)로 바꿔요. 지금 보고 있는 화면과 견줄 때 써요. */
export function toHrefPath(href: Href | null): string | null {
  if (!href) return null;
  if (typeof href === 'string') return href.split(/[?#]/)[0];
  const params = (href.params ?? {}) as Record<string, unknown>;
  return href.pathname.replace(/\[(\w+)\]/g, (_, key: string) => String(params[key] ?? ''));
}

/**
 * 앱을 보고 있을 때 온 푸시. 종 버튼의 안 읽은 점과 알림함을 새로 받고, 앱 안 알림 카드를 띄워요.
 * 알림함이나 알림이 가리키는 화면을 보고 있으면 카드는 띄우지 않아요 (이미 보고 있어서요).
 * 스크랩한 공모전 마감처럼 급하지 않은 알림도 카드를 띄우지 않아요.
 * 종류를 못 찾으면(목록을 못 받았을 때) 알 수 없어서 카드를 띄워요.
 * 연달아 오면 카드를 띄우는 푸시 중 마지막 것이 남아요.
 * 새 푸시가 카드를 띄우지 않으면 떠 있던 카드는 그대로 둬요 (그 알림도 맞는 알림이고 곧 사라져요).
 */
export async function handleForegroundPush(notification: Notifications.Notification) {
  const { content, identifier } = notification.request;
  const data = toPushData(content.data);
  const { notificationId, actionPath } = data;
  const order = ++latestPush;
  // 종 버튼의 안 읽은 점과 알림함은 종류 조회를 기다리지 않고 바로 새로 받아요
  void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
  // 새로 생긴 방의 첫 메시지예요. 아직 실시간으로 받지 않는 방이라 여기서 채팅 탭의 수를 새로 받아요
  if (data.type === 'CHAT_MESSAGE') refreshAllChatUnread();
  const found = await resolvePushNotification(data, content, {
    lookup: isInAppNoticeHostActive(),
  });
  // 조회하는 사이 더 새 푸시가 카드를 띄웠으면 덮지 않아요.
  // 새 푸시가 카드를 띄우지 않았으면(급하지 않은 알림 등) 이 푸시는 그대로 띄워요
  if (order < shownPush) return;
  // 그사이 로그아웃했으면 띄우지 않아요
  if (!isInAppNoticeHostActive()) return;
  if (found && QUIET_TYPES.includes(found.type)) return;

  const href = toNotificationHref(found, actionPath);
  const visiblePath = getVisiblePath();
  if (visiblePath === NOTIFICATIONS_PATH) return;
  const path = toHrefPath(href);
  // 내 팀 탭은 다른 팀을 보고 있을 수 있어서 띄워요
  if (path && path === visiblePath && path !== '/team') return;

  shownPush = order;
  showInAppNotice({
    key: identifier,
    notificationId,
    type: found?.type ?? null,
    title: found?.title ?? content.title ?? '',
    body: found?.body ?? content.body ?? '',
    href,
  });
}

/** 카드를 눌렀을 때: 읽음으로 바꾸고 그 화면을 열어요. 갈 곳이 없으면 알림함을 열어요. */
export function openInAppNotice(notice: InAppNotice) {
  dismissInAppNotice(notice.key);
  if (notice.notificationId !== null) {
    void readNotification(notice.notificationId)
      .then(() => queryClient.invalidateQueries({ queryKey: notificationKeys.all }))
      .catch(() => undefined);
  }
  openNotificationHref(notice.href ?? NOTIFICATIONS_PATH);
}

/** 알림이 가리키는 화면을 열어요. 내 팀은 탭이라, 쌓지 않고 탭으로 가요 (알림함과 같아요). */
export function openNotificationHref(href: Href) {
  if (toHrefPath(href) === '/team') router.navigate(href);
  else router.push(href);
}
