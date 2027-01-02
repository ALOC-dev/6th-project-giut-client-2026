import type * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

import { getNotifications, readNotification } from '@/api/notification';
import { queryClient } from '@/api/queryClient';
import type { AppNotification } from '@/screens/notification/notification';

import {
  handleForegroundPush,
  openInAppNotice,
  resolvePushNotification,
  toHrefPath,
  toNotificationHref,
} from '../foregroundPush';
import {
  getInAppNotice,
  registerInAppNoticeHost,
  resetInAppNotice,
  setVisiblePath,
  type InAppNotice,
} from '../inAppNotice';
import { toPushData } from '../pushRoutes';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), navigate: jest.fn() } }));
jest.mock('@/api/notification', () => ({
  getNotifications: jest.fn(),
  readNotification: jest.fn(),
  notificationKeys: { all: ['notifications'] },
}));
jest.mock('@/api/queryClient', () => ({ queryClient: { invalidateQueries: jest.fn() } }));

const serverNotification = (overrides: Partial<AppNotification> = {}): AppNotification => ({
  id: 9,
  type: 'TEAM_APPLICATION_RECEIVED',
  title: '이하은님이 내 팀에 지원했어요',
  body: '청년 정책 숏폼 영상 공모전',
  actionPath: '/teams/5',
  payload: { teamId: 5, applicationId: 3 },
  read: false,
  readAt: null,
  createdAt: '2027-01-01T00:00:00Z',
  ...overrides,
});

const push = (data: Record<string, unknown>, title = '푸시 제목', body = '푸시 내용') =>
  ({
    request: { identifier: 'push-1', content: { title, body, data } },
  }) as unknown as Notifications.Notification;

beforeEach(() => {
  jest.clearAllMocks();
  resetInAppNotice();
  jest.mocked(getNotifications).mockResolvedValue({
    notifications: [serverNotification()],
    nextCursor: null,
    hasNext: false,
  });
  jest.mocked(readNotification).mockResolvedValue(undefined);
  jest.mocked(queryClient.invalidateQueries).mockResolvedValue(undefined);
});

describe('toNotificationHref', () => {
  it('opens the team in the my-team tab for a new applicant, like the notification list', () => {
    expect(toNotificationHref(serverNotification(), '/teams/5')).toEqual({
      pathname: '/team',
      params: { teamId: '5', focus: '9' },
    });
  });

  it('opens team and competition details', () => {
    const accepted = serverNotification({ type: 'TEAM_APPLICATION_ACCEPTED' });
    expect(toNotificationHref(accepted, null)).toEqual({
      pathname: '/team/[id]',
      params: { id: '5' },
    });
    const deadline = serverNotification({
      type: 'COMPETITION_DEADLINE_SOON',
      payload: { competitionId: 4 },
      actionPath: '/competitions/4',
    });
    expect(toNotificationHref(deadline, null)).toEqual({
      pathname: '/contest/[id]',
      params: { id: '4' },
    });
  });

  it('falls back to the push path when the list does not know the place', () => {
    const notice = serverNotification({ type: 'SYSTEM', payload: {}, actionPath: '/chat-rooms/7' });
    expect(toNotificationHref(notice, null)).toEqual({
      pathname: '/chat/[id]',
      params: { id: '7' },
    });
    expect(toNotificationHref(null, '/teams/2')).toEqual({
      pathname: '/team/[id]',
      params: { id: '2' },
    });
    expect(toNotificationHref(null, null)).toBeNull();
  });
});

describe('resolvePushNotification', () => {
  const text = { title: '푸시 제목', body: '푸시 내용' };

  it('uses the kind in the push without loading the list', async () => {
    const data = toPushData({
      notificationId: 9,
      type: 'TEAM_APPLICATION_RECEIVED',
      actionPath: '/teams/5',
      payload: { teamId: 5 },
    });

    await expect(resolvePushNotification(data, text)).resolves.toMatchObject({
      id: 9,
      type: 'TEAM_APPLICATION_RECEIVED',
      title: '푸시 제목',
      body: '푸시 내용',
      payload: { teamId: 5 },
    });
    expect(getNotifications).not.toHaveBeenCalled();
  });

  it('opens the my-team tab even when the payload is missing', async () => {
    const data = toPushData({
      notificationId: 9,
      type: 'TEAM_APPLICATION_RECEIVED',
      actionPath: '/teams/5',
    });

    const found = await resolvePushNotification(data, text);

    expect(toNotificationHref(found, data.actionPath)).toEqual({
      pathname: '/team',
      params: { teamId: '5', focus: '9' },
    });
  });

  it('uses a new focus each time when the push has no notification id', async () => {
    const data = toPushData({ type: 'TEAM_APPLICATION_RECEIVED', actionPath: '/teams/5' });
    const found = await resolvePushNotification(data, text);

    const first = toNotificationHref(found, data.actionPath) as unknown as {
      params: { focus: string };
    };
    const second = toNotificationHref(found, data.actionPath) as unknown as {
      params: { focus: string };
    };

    expect(first.params.focus).not.toBe('0');
    expect(second.params.focus).not.toBe(first.params.focus);
  });

  it('looks it up in the list only when the push has no kind', async () => {
    const data = toPushData({ notificationId: 9, actionPath: '/teams/5' });

    await expect(resolvePushNotification(data, text)).resolves.toMatchObject({ id: 9 });
    await expect(resolvePushNotification(data, text, { lookup: false })).resolves.toBeNull();
    expect(getNotifications).toHaveBeenCalledTimes(1);
  });
});

describe('toHrefPath', () => {
  it('fills in the route params like usePathname', () => {
    expect(toHrefPath({ pathname: '/team/[id]', params: { id: '5' } })).toBe('/team/5');
    expect(toHrefPath('/notifications?tab=TEAM')).toBe('/notifications');
    expect(toHrefPath(null)).toBeNull();
  });
});

describe('handleForegroundPush', () => {
  it('채팅 첫 메시지가 오면 채팅 탭의 수도 새로 받는다', async () => {
    await handleForegroundPush(push({ type: 'CHAT_MESSAGE', actionPath: '/chat-rooms/7' }));
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['chatUnread'] });
  });

  it('only refreshes the bell when no in-app card can be shown', async () => {
    await handleForegroundPush(push({ notificationId: 9 }));

    expect(getNotifications).not.toHaveBeenCalled();
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['notifications'] });
    expect(getInAppNotice()).toBeNull();
  });

  it('shows the card with the kind and text of the server notification', async () => {
    registerInAppNoticeHost();
    setVisiblePath('/');

    await handleForegroundPush(push({ notificationId: 9, actionPath: '/teams/5' }));

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['notifications'] });
    expect(getInAppNotice()).toEqual({
      key: 'push-1',
      notificationId: 9,
      type: 'TEAM_APPLICATION_RECEIVED',
      title: '이하은님이 내 팀에 지원했어요',
      body: '청년 정책 숏폼 영상 공모전',
      href: { pathname: '/team', params: { teamId: '5', focus: '9' } },
    });
  });

  it('uses the push text when the notification cannot be found', async () => {
    registerInAppNoticeHost();
    jest.mocked(getNotifications).mockRejectedValue(new Error('network'));

    await handleForegroundPush(push({ notificationId: 9, actionPath: '/competitions/4' }));

    expect(getInAppNotice()).toMatchObject({
      type: null,
      title: '푸시 제목',
      body: '푸시 내용',
      href: { pathname: '/contest/[id]', params: { id: '4' } },
    });
  });

  it('skips the card on the notification list', async () => {
    registerInAppNoticeHost();
    setVisiblePath('/notifications');

    await handleForegroundPush(push({ notificationId: 9 }));

    expect(queryClient.invalidateQueries).toHaveBeenCalled();
    expect(getInAppNotice()).toBeNull();
  });

  it('skips the card on the screen the notification points to', async () => {
    registerInAppNoticeHost();
    setVisiblePath('/team/5');
    jest.mocked(getNotifications).mockResolvedValue({
      notifications: [serverNotification({ type: 'TEAM_APPLICATION_ACCEPTED' })],
      nextCursor: null,
      hasNext: false,
    });

    await handleForegroundPush(push({ notificationId: 9 }));

    expect(getInAppNotice()).toBeNull();
  });

  it('keeps scrapped competition deadlines quiet while the app is open', async () => {
    registerInAppNoticeHost();
    setVisiblePath('/');
    jest.mocked(getNotifications).mockResolvedValue({
      notifications: [
        serverNotification({
          type: 'COMPETITION_DEADLINE_SOON',
          payload: { competitionId: 4 },
          actionPath: '/competitions/4',
        }),
      ],
      nextCursor: null,
      hasNext: false,
    });

    await handleForegroundPush(push({ notificationId: 9 }));

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['notifications'] });
    expect(getInAppNotice()).toBeNull();
  });

  it('still shows it in the my-team tab, which may show another team', async () => {
    registerInAppNoticeHost();
    setVisiblePath('/team');

    await handleForegroundPush(push({ notificationId: 9 }));

    expect(getInAppNotice()).not.toBeNull();
  });

  it('keeps the newer card when an older lookup finishes late', async () => {
    registerInAppNoticeHost();
    let finishOlder: (page: Awaited<ReturnType<typeof getNotifications>>) => void = () => {};
    jest
      .mocked(getNotifications)
      .mockImplementationOnce(() => new Promise((resolve) => (finishOlder = resolve)))
      .mockResolvedValueOnce({
        notifications: [serverNotification({ id: 10, title: '새 알림' })],
        nextCursor: null,
        hasNext: false,
      });
    const older = { request: { identifier: 'push-old', content: { data: { notificationId: 9 } } } };
    const newer = {
      request: { identifier: 'push-new', content: { data: { notificationId: 10 } } },
    };

    const olderDone = handleForegroundPush(older as unknown as Notifications.Notification);
    await handleForegroundPush(newer as unknown as Notifications.Notification);
    finishOlder({ notifications: [serverNotification()], nextCursor: null, hasNext: false });
    await olderDone;

    expect(getInAppNotice()).toMatchObject({ key: 'push-new', title: '새 알림' });
  });

  it('uses the kind in the push without loading the list', async () => {
    registerInAppNoticeHost();

    await handleForegroundPush(
      push({
        notificationId: 9,
        type: 'TEAM_INVITED',
        actionPath: '/teams/5',
        payload: { teamId: 5 },
      }),
    );

    expect(getNotifications).not.toHaveBeenCalled();
    expect(getInAppNotice()).toMatchObject({
      type: 'TEAM_INVITED',
      title: '푸시 제목',
      body: '푸시 내용',
      href: { pathname: '/team/[id]', params: { id: '5' } },
    });
  });

  it('keeps a quiet kind in the push quiet without loading the list', async () => {
    registerInAppNoticeHost();

    await handleForegroundPush(
      push({
        notificationId: 11,
        type: 'COMPETITION_DEADLINE_SOON',
        actionPath: '/competitions/4',
      }),
    );

    expect(getNotifications).not.toHaveBeenCalled();
    expect(getInAppNotice()).toBeNull();
  });

  it('refreshes the bell without waiting for the lookup', async () => {
    registerInAppNoticeHost();
    let finish: (page: Awaited<ReturnType<typeof getNotifications>>) => void = () => {};
    jest
      .mocked(getNotifications)
      .mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));

    const done = handleForegroundPush(push({ notificationId: 9 }));

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['notifications'] });
    finish({ notifications: [serverNotification()], nextCursor: null, hasNext: false });
    await done;
  });

  it('still shows an older push when the newer one stays quiet', async () => {
    registerInAppNoticeHost();
    let finishOlder: (page: Awaited<ReturnType<typeof getNotifications>>) => void = () => {};
    const deadline = serverNotification({
      id: 11,
      type: 'COMPETITION_DEADLINE_SOON',
      payload: { competitionId: 4 },
      actionPath: '/competitions/4',
    });
    jest
      .mocked(getNotifications)
      .mockImplementationOnce(() => new Promise((resolve) => (finishOlder = resolve)))
      .mockResolvedValueOnce({ notifications: [deadline], nextCursor: null, hasNext: false });
    const older = { request: { identifier: 'push-old', content: { data: { notificationId: 9 } } } };
    const quiet = {
      request: { identifier: 'push-quiet', content: { data: { notificationId: 11 } } },
    };

    const olderDone = handleForegroundPush(older as unknown as Notifications.Notification);
    await handleForegroundPush(quiet as unknown as Notifications.Notification);
    finishOlder({ notifications: [serverNotification()], nextCursor: null, hasNext: false });
    await olderDone;

    expect(getInAppNotice()).toMatchObject({ key: 'push-old' });
  });
});

describe('openInAppNotice', () => {
  const notice = (overrides: Partial<InAppNotice> = {}): InAppNotice => ({
    key: 'push-1',
    notificationId: 9,
    type: 'TEAM_APPLICATION_ACCEPTED',
    title: '제목',
    body: '내용',
    href: { pathname: '/team/[id]', params: { id: '5' } },
    ...overrides,
  });

  it('marks it as read and opens the screen', async () => {
    await openInAppNotice(notice());

    expect(readNotification).toHaveBeenCalledWith(9);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/team/[id]', params: { id: '5' } });
  });

  it('goes to the my-team tab without stacking it', () => {
    const href = { pathname: '/team', params: { teamId: '5', focus: '9' } } as const;
    openInAppNotice(notice({ href }));

    expect(router.navigate).toHaveBeenCalledWith(href);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('opens the notification list when there is nowhere else to go', () => {
    openInAppNotice(notice({ href: null, notificationId: null }));

    expect(readNotification).not.toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith('/notifications');
  });
});
