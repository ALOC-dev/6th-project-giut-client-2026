import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import { getUnreadNotificationCount } from '@/api/notification/notificationApi';
import { notificationKeys } from '@/api/notification';

import { AppIconBadge, setAppIconBadge } from '../AppIconBadge';

jest.mock('expo-notifications', () => ({ setBadgeCountAsync: jest.fn() }));
jest.mock('@/api/notification/notificationApi', () => ({ getUnreadNotificationCount: jest.fn() }));

const setBadge = jest.mocked(Notifications.setBadgeCountAsync);
const getCount = jest.mocked(getUnreadNotificationCount);
let client: QueryClient;
let changeAppState: (state: AppStateStatus) => void;

beforeEach(() => {
  jest.clearAllMocks();
  Platform.OS = 'ios';
  setBadge.mockResolvedValue(true);
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeAppState = listener;
    return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
  });
});

afterEach(() => {
  client.clear();
  jest.restoreAllMocks();
});

const setup = () =>
  render(
    <QueryClientProvider client={client}>
      <AppIconBadge />
    </QueryClientProvider>,
  );

describe('AppIconBadge', () => {
  it('알림을 읽어 안 읽은 수를 다시 받으면 아이콘의 숫자를 없애요', async () => {
    getCount.mockResolvedValue(1);
    await setup();
    await waitFor(() => expect(setBadge).toHaveBeenLastCalledWith(1));

    // 푸시를 눌러 읽으면 알림 데이터를 모두 새로 받아요
    getCount.mockResolvedValue(0);
    await act(async () => client.invalidateQueries({ queryKey: notificationKeys.all }));
    await waitFor(() => expect(setBadge).toHaveBeenLastCalledWith(0));
  });

  it('앱으로 돌아오면 수가 전과 같아도 아이콘을 다시 맞춰요', async () => {
    getCount.mockResolvedValue(0);
    await setup();
    await waitFor(() => expect(setBadge).toHaveBeenCalledTimes(1));

    await act(async () => changeAppState('active'));
    await waitFor(() => expect(setBadge).toHaveBeenCalledTimes(2));
    expect(setBadge).toHaveBeenLastCalledWith(0);
  });

  it('수를 못 받으면 아이콘을 그대로 둬요', async () => {
    getCount.mockRejectedValue(new Error('network'));
    await setup();
    await waitFor(() => expect(client.isFetching()).toBe(0));
    expect(setBadge).not.toHaveBeenCalled();
  });

  it('바꾸지 못해도 던지지 않고, iOS가 아니면 바꾸지 않아요', async () => {
    setBadge.mockRejectedValue(new Error('native'));
    await expect(setAppIconBadge(0)).resolves.toBeUndefined();

    setBadge.mockClear();
    Platform.OS = 'android';
    await setAppIconBadge(0);
    expect(setBadge).not.toHaveBeenCalled();
  });
});
