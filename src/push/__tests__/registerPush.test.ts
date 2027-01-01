import AsyncStorage from '@react-native-async-storage/async-storage';
import { AxiosError, AxiosHeaders } from 'axios';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { getInstallationId } from '../installationId';
import { registerPushDevice, unregisterPushDevice } from '../pushApi';
import { getPushPreference, savePushPreference } from '../pushPreference';
import {
  disablePush,
  enablePush,
  isPushRegistered,
  registerForPushNotifications,
  TOKEN_WAIT_MS,
  UNREGISTER_WAIT_MS,
  unregisterForPushNotifications,
} from '../registerPush';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0', extra: { eas: { projectId: 'project-1' } } } },
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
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

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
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

describe('알림 설정에서 켜고 끄기', () => {
  const forbidden = () =>
    new AxiosError('forbidden', undefined, undefined, undefined, {
      status: 403,
      data: {},
      statusText: '',
      headers: {},
      config: { headers: new AxiosHeaders() },
    });

  it('끄면 등록을 풀고, 앱을 다시 켜도 권한을 묻거나 등록하지 않아요', async () => {
    await disablePush();
    expect(unregisterPushDevice).toHaveBeenCalledWith('install-1');

    await expect(registerForPushNotifications()).resolves.toBe('disabled');
    expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
    expect(registerPushDevice).not.toHaveBeenCalled();
  });

  it('끄지 못하면 켜진 상태로 되돌리고 다시 등록해요', async () => {
    jest.mocked(unregisterPushDevice).mockRejectedValue(new Error('network'));

    await expect(disablePush()).rejects.toThrow('network');
    await expect(getPushPreference()).resolves.toBe('on');
    await expect(registerForPushNotifications()).resolves.toBe('registered');
  });

  it('다시 켜면 등록하고 켠 상태를 기억해요', async () => {
    await disablePush();
    await expect(enablePush()).resolves.toBe('registered');
    expect(registerPushDevice).toHaveBeenCalledTimes(1);
    await expect(getPushPreference()).resolves.toBe('on');
  });

  it('켜다가 등록하지 못하면 꺼진 상태로 되돌려요', async () => {
    await disablePush();
    jest.mocked(registerPushDevice).mockRejectedValue(new Error('network'));

    await expect(enablePush()).resolves.toBe('failed');
    await expect(getPushPreference()).resolves.toBe('off');
  });

  it('켜는 중에 로그아웃해도 켠 상태를 기억해요', async () => {
    await disablePush();
    const token = deferred<{ type: 'expo'; data: string }>();
    jest.mocked(Notifications.getExpoPushTokenAsync).mockReturnValueOnce(token.promise);
    const enabling = enablePush();
    await waitForCall(Notifications.getExpoPushTokenAsync);

    const loggingOut = unregisterForPushNotifications();
    token.resolve({ type: 'expo', data: 'ExponentPushToken[abc]' });

    await expect(enabling).resolves.toBe('cancelled');
    await loggingOut;
    await expect(getPushPreference()).resolves.toBe('on');
  });

  it('끄는 중에 로그아웃했으면 끄기가 실패해도 다시 등록하지 않아요', async () => {
    let failDelete: (error: Error) => void = () => undefined;
    jest
      .mocked(unregisterPushDevice)
      .mockReturnValueOnce(new Promise<void>((_resolve, reject) => (failDelete = reject)));
    const disabling = disablePush();
    await waitForCall(unregisterPushDevice);

    await unregisterForPushNotifications();
    failDelete(new Error('network'));

    await disabling;
    expect(registerPushDevice).not.toHaveBeenCalled();
    await expect(getPushPreference()).resolves.toBe('off');
  });

  it('끄는 중에 앱이 꺼졌으면 다음에 켤 때 등록을 마저 풀어요', async () => {
    await savePushPreference('turning-off');
    jest.mocked(unregisterPushDevice).mockRejectedValueOnce(new Error('network'));

    await expect(registerForPushNotifications()).resolves.toBe('disabled');
    await expect(getPushPreference()).resolves.toBe('turning-off');

    await expect(registerForPushNotifications()).resolves.toBe('disabled');
    await expect(getPushPreference()).resolves.toBe('off');
    expect(registerPushDevice).not.toHaveBeenCalled();
  });

  it('푸시 토큰이 오지 않으면 기다리기를 멈추고 꺼진 상태로 되돌려요', async () => {
    jest.useFakeTimers();
    try {
      jest
        .mocked(Notifications.getExpoPushTokenAsync)
        .mockReturnValueOnce(new Promise(() => undefined));
      const enabling = enablePush();
      await jest.advanceTimersByTimeAsync(TOKEN_WAIT_MS);

      await expect(enabling).resolves.toBe('failed');
      await expect(getPushPreference()).resolves.toBe('off');
    } finally {
      jest.useRealTimers();
    }
  });

  it('등록했는지 알려줘요', async () => {
    await enablePush();
    expect(isPushRegistered()).toBe(true);
    await disablePush();
    expect(isPushRegistered()).toBe(false);
  });

  it('학교 인증 전(403)에도 고른 값을 기억해요', async () => {
    jest.mocked(unregisterPushDevice).mockRejectedValue(forbidden());
    jest.mocked(registerPushDevice).mockRejectedValue(forbidden());

    await disablePush();
    await expect(getPushPreference()).resolves.toBe('off');
    await expect(enablePush()).resolves.toBe('unverified');
    await expect(getPushPreference()).resolves.toBe('on');
  });
});

async function waitForCall(fn: jest.Mock | ((...args: never[]) => unknown)) {
  for (let i = 0; i < 20 && jest.mocked(fn).mock.calls.length === 0; i += 1) {
    await Promise.resolve();
  }
}
