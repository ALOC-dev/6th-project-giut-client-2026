import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { getInstallationId } from '../installationId';
import { registerPushDevice, unregisterPushDevice } from '../pushApi';
import {
  registerForPushNotifications,
  UNREGISTER_WAIT_MS,
  unregisterForPushNotifications,
} from '../registerPush';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0', extra: { eas: { projectId: 'project-1' } } } },
}));
jest.mock('expo-device', () => ({ isDevice: true }));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 6 },
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
}));
jest.mock('../installationId', () => ({ getInstallationId: jest.fn() }));
jest.mock('../pushApi', () => ({ registerPushDevice: jest.fn(), unregisterPushDevice: jest.fn() }));

const device = Device as { isDevice: boolean };

function deferred<T = void>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((done) => (resolve = done));
  return { promise, resolve };
}

beforeEach(() => {
  jest.clearAllMocks();
  Platform.OS = 'android';
  device.isDevice = true;
  jest.mocked(getInstallationId).mockResolvedValue('install-1');
  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ status: 'granted' } as never);
  jest
    .mocked(Notifications.getExpoPushTokenAsync)
    .mockResolvedValue({ type: 'expo', data: 'ExponentPushToken[abc]' });
  jest.mocked(registerPushDevice).mockResolvedValue(undefined);
  jest.mocked(unregisterPushDevice).mockResolvedValue(undefined);
});

describe('registerForPushNotifications', () => {
  it('creates the channel first on Android and registers the Expo token', async () => {
    await expect(registerForPushNotifications()).resolves.toBe('registered');

    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith('default', {
      name: '기본 알림',
      importance: 6,
    });
    expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'project-1' });
    expect(registerPushDevice).toHaveBeenCalledWith('install-1', {
      pushToken: 'ExponentPushToken[abc]',
      platform: 'ANDROID',
      appVersion: '1.0.0',
    });
  });

  it('asks for permission and stops when it is refused', async () => {
    Platform.OS = 'ios';
    jest
      .mocked(Notifications.getPermissionsAsync)
      .mockResolvedValue({ status: 'undetermined' } as never);
    jest
      .mocked(Notifications.requestPermissionsAsync)
      .mockResolvedValue({ status: 'denied' } as never);

    await expect(registerForPushNotifications()).resolves.toBe('denied');
    expect(Notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
    expect(registerPushDevice).not.toHaveBeenCalled();
  });

  it('sends IOS for iPhones', async () => {
    Platform.OS = 'ios';
    await registerForPushNotifications();

    expect(registerPushDevice).toHaveBeenCalledWith(
      'install-1',
      expect.objectContaining({ platform: 'IOS' }),
    );
  });

  it('skips simulators and the web', async () => {
    device.isDevice = false;
    await expect(registerForPushNotifications()).resolves.toBe('unsupported');
    device.isDevice = true;
    Platform.OS = 'web';
    await expect(registerForPushNotifications()).resolves.toBe('unsupported');
    expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
  });

  it('reports a failure without throwing (403 before student verification)', async () => {
    jest.mocked(registerPushDevice).mockRejectedValue(new Error('403'));

    await expect(registerForPushNotifications()).resolves.toBe('failed');
  });

  it('registers once when called twice at the same time', async () => {
    const [first, second] = await Promise.all([
      registerForPushNotifications(),
      registerForPushNotifications(),
    ]);

    expect([first, second]).toEqual(['registered', 'registered']);
    expect(registerPushDevice).toHaveBeenCalledTimes(1);
  });

  it('registers again with the new token when it changes mid-registration', async () => {
    const token = deferred<{ type: 'expo'; data: string }>();
    jest.mocked(Notifications.getExpoPushTokenAsync).mockReturnValueOnce(token.promise);
    const first = registerForPushNotifications();
    await Promise.resolve();

    jest
      .mocked(Notifications.getExpoPushTokenAsync)
      .mockResolvedValue({ type: 'expo', data: 'ExponentPushToken[new]' });
    void registerForPushNotifications({ refresh: true });
    token.resolve({ type: 'expo', data: 'ExponentPushToken[old]' });

    await expect(first).resolves.toBe('registered');
    expect(registerPushDevice).toHaveBeenCalledTimes(2);
    expect(jest.mocked(registerPushDevice).mock.calls[1][1].pushToken).toBe(
      'ExponentPushToken[new]',
    );
  });
});

describe('unregisterForPushNotifications', () => {
  it('removes this device and keeps going when the server fails', async () => {
    jest.mocked(unregisterPushDevice).mockRejectedValue(new Error('network'));

    await expect(unregisterForPushNotifications()).resolves.toBeUndefined();
    expect(unregisterPushDevice).toHaveBeenCalledWith('install-1');
  });

  it('does not register after logging out while the permission prompt was open', async () => {
    const permission = deferred<{ status: string }>();
    jest.mocked(Notifications.getPermissionsAsync).mockReturnValue(permission.promise as never);
    const registering = registerForPushNotifications();
    await Promise.resolve();

    const unregistering = unregisterForPushNotifications();
    permission.resolve({ status: 'granted' });

    await expect(registering).resolves.toBe('cancelled');
    await unregistering;
    expect(registerPushDevice).not.toHaveBeenCalled();
    expect(unregisterPushDevice).toHaveBeenCalledTimes(1);
  });

  it('removes the device only after a registration already sent has finished', async () => {
    const put = deferred();
    jest.mocked(registerPushDevice).mockReturnValue(put.promise);
    const registering = registerForPushNotifications();
    await waitForCall(registerPushDevice);

    const unregistering = unregisterForPushNotifications();
    await Promise.resolve();
    expect(unregisterPushDevice).not.toHaveBeenCalled();

    put.resolve();
    await registering;
    await unregistering;
    expect(unregisterPushDevice).toHaveBeenCalledTimes(1);
  });

  it('stops waiting after a few seconds offline, and the next login waits for it', async () => {
    jest.useFakeTimers();
    try {
      const del = deferred();
      jest.mocked(unregisterPushDevice).mockReturnValue(del.promise);
      let finished = false;
      void unregisterForPushNotifications().then(() => (finished = true));

      await jest.advanceTimersByTimeAsync(UNREGISTER_WAIT_MS);
      expect(finished).toBe(true);

      // 다음 로그인의 등록은 늦게 도착할 등록 해제보다 먼저 가지 않아요
      const registering = registerForPushNotifications();
      await jest.advanceTimersByTimeAsync(0);
      expect(registerPushDevice).not.toHaveBeenCalled();

      del.resolve();
      await expect(registering).resolves.toBe('registered');
      expect(registerPushDevice).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });
});

async function waitForCall(fn: jest.Mock | ((...args: never[]) => unknown)) {
  for (let i = 0; i < 20 && jest.mocked(fn).mock.calls.length === 0; i += 1) {
    await Promise.resolve();
  }
}
