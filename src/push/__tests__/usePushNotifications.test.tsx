import { renderHook, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';

import { markNotificationRead } from '../pushApi';
import { registerForPushNotifications } from '../registerPush';
import { resetHandledPushResponses, usePushNotifications } from '../usePushNotifications';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('expo-notifications', () => ({
  addPushTokenListener: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(),
  getLastNotificationResponseAsync: jest.fn(),
  clearLastNotificationResponseAsync: jest.fn(),
  setNotificationHandler: jest.fn(),
}));
jest.mock('../pushApi', () => ({ markNotificationRead: jest.fn() }));
jest.mock('../registerPush', () => ({ registerForPushNotifications: jest.fn() }));

const response = (id: string, data: Record<string, unknown>) =>
  ({
    actionIdentifier: 'expo.modules.notifications.actions.DEFAULT',
    notification: { request: { identifier: id, content: { data } } },
  }) as unknown as Notifications.NotificationResponse;

const removeToken = jest.fn();
const removeResponse = jest.fn();
let onResponse: (response: Notifications.NotificationResponse) => void = () => undefined;

beforeEach(() => {
  jest.clearAllMocks();
  resetHandledPushResponses();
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
    onToken({ type: 'ios', data: 'new-token' });
    expect(registerForPushNotifications).toHaveBeenCalledTimes(2);
    expect(registerForPushNotifications).toHaveBeenLastCalledWith({ refresh: true });
  });

  it('reads and opens a tapped notification once', async () => {
    await renderHook(() => usePushNotifications(true));

    const tapped = response('push-1', { notificationId: 9, actionPath: '/teams/5' });
    onResponse(tapped);
    onResponse(tapped);

    expect(markNotificationRead).toHaveBeenCalledTimes(1);
    expect(markNotificationRead).toHaveBeenCalledWith(9);
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/team/[id]', params: { id: '5' } });
    expect(Notifications.clearLastNotificationResponseAsync).toHaveBeenCalled();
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

    expect(markNotificationRead).toHaveBeenCalledWith(4);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('stops listening when signed out', async () => {
    const view = await renderHook(({ on }: { on: boolean }) => usePushNotifications(on), {
      initialProps: { on: true },
    });

    await view.rerender({ on: false });

    expect(removeToken).toHaveBeenCalled();
    expect(removeResponse).toHaveBeenCalled();
  });
});
