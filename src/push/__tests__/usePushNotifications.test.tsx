import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';

import { handleForegroundPush, resolvePushNotification } from '../foregroundPush';
import { registerInAppNoticeHost, resetInAppNotice } from '../inAppNotice';
import { markNotificationRead } from '../pushApi';
import { registerForPushNotifications } from '../registerPush';
import {
  configurePushNotifications,
  resetHandledPushResponses,
  usePushNotifications,
} from '../usePushNotifications';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), navigate: jest.fn() } }));
jest.mock('@/api/notification', () => ({ notificationKeys: { all: ['notifications'] } }));
jest.mock('@/api/queryClient', () => ({ queryClient: { invalidateQueries: jest.fn() } }));
jest.mock('expo-notifications', () => ({
  addPushTokenListener: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(),
  addNotificationReceivedListener: jest.fn(),
  getLastNotificationResponseAsync: jest.fn(),
  clearLastNotificationResponseAsync: jest.fn(),
  setNotificationHandler: jest.fn(),
}));
jest.mock('../pushApi', () => ({ markNotificationRead: jest.fn() }));
jest.mock('../registerPush', () => ({ registerForPushNotifications: jest.fn() }));
// 화면을 정하는 기준은 진짜를 쓰고, 목록에서 알림을 찾는 것만 바꿔요
const actualForeground =
  jest.requireActual<typeof import('../foregroundPush')>('../foregroundPush');
jest.mock('../foregroundPush', () => ({
  ...jest.requireActual('../foregroundPush'),
  handleForegroundPush: jest.fn(),
  resolvePushNotification: jest.fn(),
}));

const response = (id: string, data: Record<string, unknown>) =>
  ({
    actionIdentifier: 'expo.modules.notifications.actions.DEFAULT',
    notification: { request: { identifier: id, content: { data } } },
  }) as unknown as Notifications.NotificationResponse;

const removeToken = jest.fn();
const removeResponse = jest.fn();
const removeReceived = jest.fn();
let onResponse: (response: Notifications.NotificationResponse) => void = () => undefined;

beforeEach(() => {
  jest.clearAllMocks();
  resetHandledPushResponses();
  resetInAppNotice();
  jest
    .mocked(Notifications.addNotificationReceivedListener)
    .mockReturnValue({ remove: removeReceived });
  Platform.OS = 'ios';
  jest.mocked(Notifications.addPushTokenListener).mockReturnValue({ remove: removeToken });
  jest
    .mocked(Notifications.addNotificationResponseReceivedListener)
    .mockImplementation((listener) => {
      onResponse = listener;
      return { remove: removeResponse };
    });
  jest.mocked(Notifications.getLastNotificationResponseAsync).mockResolvedValue(null);
  jest.mocked(Notifications.clearLastNotificationResponseAsync).mockResolvedValue(undefined);
  jest.mocked(markNotificationRead).mockResolvedValue(undefined);
  jest.mocked(registerForPushNotifications).mockResolvedValue('registered');
  // 푸시에 종류가 있으면 진짜처럼 만들고, 없으면 목록에서 못 찾은 것으로 해요
  jest
    .mocked(resolvePushNotification)
    .mockImplementation((data, text) =>
      actualForeground.resolvePushNotification(data, text, { lookup: false }),
    );
});

describe('usePushNotifications', () => {
  it('does nothing until the user is signed in', async () => {
    await renderHook(() => usePushNotifications(false));

    expect(registerForPushNotifications).not.toHaveBeenCalled();
    expect(Notifications.addNotificationResponseReceivedListener).not.toHaveBeenCalled();
  });

  it('registers the device and again when the token changes', async () => {
    await renderHook(() => usePushNotifications(true));
    expect(registerForPushNotifications).toHaveBeenCalledTimes(1);

    const onToken = jest.mocked(Notifications.addPushTokenListener).mock.calls[0][0];
    // 처음 온 토큰은 진행 중인 등록에 합쳐지게 refresh 없이 불러요 (늦게 왔으면 이때 등록돼요)
    onToken({ type: 'ios', data: 'token' });
    expect(registerForPushNotifications).toHaveBeenCalledTimes(2);
    expect(registerForPushNotifications).toHaveBeenLastCalledWith({ refresh: false });

    // 토큰을 읽을 때마다 같은 토큰으로 이벤트가 와요. 다시 등록하면 끝없이 반복돼요
    onToken({ type: 'ios', data: 'token' });
    expect(registerForPushNotifications).toHaveBeenCalledTimes(2);

    onToken({ type: 'ios', data: 'new-token' });
    expect(registerForPushNotifications).toHaveBeenCalledTimes(3);
    expect(registerForPushNotifications).toHaveBeenLastCalledWith({ refresh: true });
  });

  it('reads and opens a tapped notification once', async () => {
    await renderHook(() => usePushNotifications(true));

    const tapped = response('push-1', { notificationId: 9, actionPath: '/teams/5' });
    onResponse(tapped);
    onResponse(tapped);

    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({ pathname: '/team/[id]', params: { id: '5' } }),
    );
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(markNotificationRead).toHaveBeenCalledTimes(1);
    expect(markNotificationRead).toHaveBeenCalledWith(9);
    expect(Notifications.clearLastNotificationResponseAsync).toHaveBeenCalled();
  });

  it('opens the my-team tab from the kind in the push, like the notification list', async () => {
    await renderHook(() => usePushNotifications(true));

    onResponse(
      response('push-5', {
        notificationId: 9,
        type: 'TEAM_APPLICATION_RECEIVED',
        actionPath: '/teams/5',
        payload: { teamId: 5, applicationId: 3 },
      }),
    );

    await waitFor(() =>
      expect(router.navigate).toHaveBeenCalledWith({
        pathname: '/team',
        params: { teamId: '5', focus: '9' },
      }),
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it('uses the found notification when the push has no kind', async () => {
    jest.mocked(resolvePushNotification).mockResolvedValueOnce({
      id: 9,
      type: 'TEAM_APPLICATION_RECEIVED',
      title: '이하은님이 내 팀에 지원했어요',
      body: '청년 정책 숏폼 영상 공모전',
      actionPath: '/teams/5',
      payload: { teamId: 5, applicationId: 3 },
      read: false,
      readAt: null,
      createdAt: '2027-01-01T00:00:00Z',
    });
    await renderHook(() => usePushNotifications(true));

    onResponse(response('push-7', { notificationId: 9, actionPath: '/teams/5' }));

    await waitFor(() =>
      expect(router.navigate).toHaveBeenCalledWith({
        pathname: '/team',
        params: { teamId: '5', focus: '9' },
      }),
    );
  });

  it('opens the notification that started the app', async () => {
    jest
      .mocked(Notifications.getLastNotificationResponseAsync)
      .mockResolvedValue(response('push-2', { notificationId: 3, actionPath: '/chat-rooms/7' }));

    await renderHook(() => usePushNotifications(true));

    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({ pathname: '/chat/[id]', params: { id: '7' } }),
    );
    expect(markNotificationRead).toHaveBeenCalledWith(3);
  });

  it('only marks as read when there is nowhere to go', async () => {
    await renderHook(() => usePushNotifications(true));

    onResponse(response('push-3', { notificationId: 4 }));

    await waitFor(() => expect(resolvePushNotification).toHaveBeenCalled());
    expect(markNotificationRead).toHaveBeenCalledWith(4);
    expect(router.push).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('does not open the screen when signed out while looking up the kind', async () => {
    let finish: (value: null) => void = () => {};
    jest
      .mocked(resolvePushNotification)
      .mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    const view = await renderHook(({ on }: { on: boolean }) => usePushNotifications(on), {
      initialProps: { on: true },
    });

    onResponse(response('push-6', { notificationId: 3, actionPath: '/chat-rooms/7' }));
    await waitFor(() => expect(resolvePushNotification).toHaveBeenCalled());
    await view.rerender({ on: false });
    await act(async () => finish(null));

    expect(router.push).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('stops listening when signed out', async () => {
    const view = await renderHook(({ on }: { on: boolean }) => usePushNotifications(on), {
      initialProps: { on: true },
    });

    await view.rerender({ on: false });

    expect(removeToken).toHaveBeenCalled();
    expect(removeResponse).toHaveBeenCalled();
    expect(removeReceived).toHaveBeenCalled();
  });

  it('hands notifications that arrive while the app is open to the in-app card', async () => {
    await renderHook(() => usePushNotifications(true));

    const arrived = response('push-4', {}).notification;
    jest.mocked(Notifications.addNotificationReceivedListener).mock.calls[0][0](arrived);

    expect(handleForegroundPush).toHaveBeenCalledWith(arrived);
  });
});

describe('configurePushNotifications', () => {
  const behavior = () => {
    configurePushNotifications();
    const { handleNotification } = jest.mocked(Notifications.setNotificationHandler).mock
      .calls[0][0]!;
    return handleNotification({} as Notifications.Notification);
  };

  it('shows the system banner when no in-app card can be shown', async () => {
    await expect(behavior()).resolves.toMatchObject({
      shouldShowBanner: true,
      shouldShowList: true,
    });
  });

  it('keeps it in the notification list but skips the banner for the in-app card', async () => {
    registerInAppNoticeHost();
    await expect(behavior()).resolves.toMatchObject({
      shouldShowBanner: false,
      shouldShowList: true,
    });
  });
});
