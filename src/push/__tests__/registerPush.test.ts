import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { getInstallationId } from '../installationId';
import { registerPushDevice, unregisterPushDevice } from '../pushApi';
import { registerForPushNotifications, unregisterForPushNotifications } from '../registerPush';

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
});

describe('unregisterForPushNotifications', () => {
  it('removes this device and keeps going when the server fails', async () => {
    jest.mocked(unregisterPushDevice).mockRejectedValue(new Error('network'));

    await expect(unregisterForPushNotifications()).resolves.toBeUndefined();
    expect(unregisterPushDevice).toHaveBeenCalledWith('install-1');
  });
});
