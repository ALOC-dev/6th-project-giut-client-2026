import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { AppState, Linking } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { getPushPreference } from '@/push/pushPreference';
import {
  disablePush,
  enablePush,
  isPushRegistered,
  registerForPushNotifications,
} from '@/push/registerPush';

import NotificationSettingsRoute from '../(protected)/notification-settings';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
jest.mock('expo-notifications', () => ({ getPermissionsAsync: jest.fn() }));
jest.mock('@/push/pushPreference', () => ({ getPushPreference: jest.fn() }));
jest.mock('@/push/registerPush', () => ({
  disablePush: jest.fn(),
  enablePush: jest.fn(),
  isPushRegistered: jest.fn(),
  registerForPushNotifications: jest.fn(),
}));
jest.mock('@/push', () => jest.requireActual('@/push/usePushSetting'));
jest.mock('@/screens/settings', () =>
  jest.requireActual('@/screens/settings/NotificationSettingsScreen'),
);

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const FAILED = '알림 설정을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.';

const setPermission = (status: string, canAskAgain = true) =>
  jest
    .mocked(Notifications.getPermissionsAsync)
    .mockResolvedValue({ status, canAskAgain } as never);

let changeAppState: (state: 'active') => void;
jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
  changeAppState = listener as typeof changeAppState;
  return { remove: jest.fn() };
});

const renderRoute = () =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <NotificationSettingsRoute />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  setPermission('granted');
  jest.mocked(getPushPreference).mockReset().mockResolvedValue('on');
  jest.mocked(isPushRegistered).mockReset().mockReturnValue(true);
  jest.mocked(disablePush).mockReset().mockResolvedValue(undefined);
  jest.mocked(enablePush).mockReset().mockResolvedValue('registered');
  jest.mocked(registerForPushNotifications).mockReset().mockResolvedValue('registered');
});

describe('NotificationSettingsRoute', () => {
  it('스위치를 끄고 다시 켜요', async () => {
    const { findByRole, getByRole } = await renderRoute();
    expect(await findByRole('switch', { checked: true })).toBeTruthy();

    jest.mocked(getPushPreference).mockResolvedValue('off');
    await fireEvent.press(getByRole('switch'));
    expect(disablePush).toHaveBeenCalledTimes(1);
    expect(await findByRole('switch', { checked: false, disabled: false })).toBeTruthy();

    jest.mocked(getPushPreference).mockResolvedValue('on');
    await fireEvent.press(getByRole('switch'));
    expect(enablePush).toHaveBeenCalledTimes(1);
    expect(await findByRole('switch', { checked: true, disabled: false })).toBeTruthy();
  });

  it('끄지 못하면 켜진 채로 두고 알려요', async () => {
    jest.mocked(disablePush).mockRejectedValue(new Error('network'));
    const { findByRole, findByText } = await renderRoute();

    await fireEvent.press(await findByRole('switch'));

    expect(await findByText(FAILED)).toBeTruthy();
    expect(await findByRole('switch', { checked: true })).toBeTruthy();
  });

  it('켜면서 권한을 거절하면 기기 설정 안내로 바뀌어요', async () => {
    setPermission('undetermined');
    const { findByRole, findByText } = await renderRoute();
    const toggle = await findByRole('switch', { checked: false });

    jest.mocked(enablePush).mockResolvedValue('denied');
    setPermission('denied', false);
    await fireEvent.press(toggle);

    expect(await findByText(/설정에서 알림이 꺼져 있어요/)).toBeTruthy();
  });

  it('먼저 시작한 확인이 늦게 끝나도 최신 상태를 덮어쓰지 않아요', async () => {
    let finishFirst: (value: never) => void = () => undefined;
    jest
      .mocked(Notifications.getPermissionsAsync)
      .mockReturnValueOnce(new Promise((resolve) => (finishFirst = resolve)));
    const { findByRole, getByRole } = await renderRoute();

    await act(async () => changeAppState('active'));
    expect(await findByRole('switch', { checked: true })).toBeTruthy();

    await act(async () => finishFirst({ status: 'denied', canAskAgain: false } as never));
    expect(getByRole('switch', { checked: true })).toBeTruthy();
  });

  it('켜져 있는데 등록되지 않았으면 화면을 열 때 등록해요', async () => {
    jest.mocked(isPushRegistered).mockReturnValue(false);
    const { findByRole } = await renderRoute();

    expect(await findByRole('switch', { checked: true })).toBeTruthy();
    expect(registerForPushNotifications).toHaveBeenCalledTimes(1);
  });

  it('기기 설정에서 알림을 켜고 돌아오면 스위치로 바뀌고 등록해요', async () => {
    setPermission('denied', false);
    jest.mocked(isPushRegistered).mockReturnValue(false);
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    const { findByRole, queryByRole } = await renderRoute();

    await fireEvent.press(await findByRole('button', { name: '설정 열기' }));
    expect(openSettings).toHaveBeenCalledTimes(1);
    expect(queryByRole('switch')).toBeNull();

    setPermission('granted');
    await act(async () => changeAppState('active'));

    expect(await findByRole('switch', { checked: true })).toBeTruthy();
    await waitFor(() => expect(registerForPushNotifications).toHaveBeenCalledTimes(1));
  });
});
