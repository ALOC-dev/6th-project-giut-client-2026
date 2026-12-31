import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { NotificationPage, NotificationResponse } from '@/api/notification';

import NotificationsRoute from '../notifications';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const mockGetNotifications = jest.fn();
const mockGetUnreadCount = jest.fn();
const mockRead = jest.fn();
const mockReadAll = jest.fn();
jest.mock('@/api/notification/notificationApi', () => ({
  getNotifications: (cursor: number | null) => mockGetNotifications(cursor),
  getUnreadNotificationCount: () => mockGetUnreadCount(),
  readNotification: (id: number) => mockRead(id),
  readAllNotifications: () => mockReadAll(),
}));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const notification = (overrides: Partial<NotificationResponse>): NotificationResponse => ({
  id: 1,
  type: 'SYSTEM',
  title: '제목',
  body: '',
  actionPath: null,
  payload: {},
  read: false,
  readAt: null,
  createdAt: minutesAgo(1),
  ...overrides,
});

const FIRST: NotificationPage = {
  notifications: [
    notification({ id: 9, type: 'TEAM_INVITED', title: 'UX러버 팀이 나를 초대했어요' }),
    notification({
      id: 8,
      type: 'TEAM_APPLICATION_ACCEPTED',
      title: '모아이 팀이 지원을 수락했어요',
    }),
    notification({ id: 7, title: '서비스 점검 안내', read: true, readAt: minutesAgo(1) }),
  ],
  nextCursor: 7,
  hasNext: false,
};

const queryClients: QueryClient[] = [];

const renderRoute = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  queryClients.push(queryClient);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <NotificationsRoute />
    </SafeAreaProvider>,
    { wrapper },
  );
};

beforeEach(() => {
  jest.clearAllMocks();
  mockGetNotifications.mockResolvedValue(FIRST);
  // 서버는 아직 받지 않은 페이지의 알림까지 세요
  mockGetUnreadCount.mockResolvedValue(5);
  mockRead.mockResolvedValue(undefined);
  mockReadAll.mockResolvedValue(undefined);
});

afterEach(() => {
  queryClients.splice(0).forEach((queryClient) => queryClient.clear());
});

describe('NotificationsRoute', () => {
  it('shows the notifications from the server with the server unread count', async () => {
    const { findByText, getByText } = await renderRoute();

    expect(await findByText('UX러버 팀이 나를 초대했어요')).toBeTruthy();
    await waitFor(() => expect(getByText('5개')).toBeTruthy());
    expect(mockGetNotifications).toHaveBeenCalledWith(null);
  });

  it('reads an unread notification when pressed, and not a read one', async () => {
    const { findByRole, getByRole, getByText } = await renderRoute();
    await waitFor(() => expect(getByText('5개')).toBeTruthy());
    mockGetUnreadCount.mockResolvedValue(4);

    await fireEvent.press(await findByRole('button', { name: /모아이 팀이 지원을 수락했어요/ }));

    expect(mockRead).toHaveBeenCalledWith(8);
    await waitFor(() => expect(getByText('4개')).toBeTruthy());

    await fireEvent.press(getByRole('button', { name: /서비스 점검 안내/ }));
    expect(mockRead).toHaveBeenCalledTimes(1);
  });

  it('reads everything at once', async () => {
    const { getByRole, getByText } = await renderRoute();
    await waitFor(() => expect(getByText('5개')).toBeTruthy());
    mockGetUnreadCount.mockResolvedValue(0);

    await fireEvent.press(getByRole('button', { name: '모두 읽음' }));

    expect(mockReadAll).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(getByText('0개')).toBeTruthy());
    expect(getByRole('button', { name: '모두 읽음' }).props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  });

  it('hides the buttons after answering an invitation and reads it', async () => {
    const { findAllByRole, queryByRole } = await renderRoute();

    await fireEvent.press((await findAllByRole('button', { name: '수락하기' }))[0]);

    await waitFor(() => expect(queryByRole('button', { name: '수락하기' })).toBeNull());
    expect(mockRead).toHaveBeenCalledWith(9);
  });

  it('asks to retry when the list fails to load', async () => {
    mockGetNotifications.mockRejectedValueOnce(new Error('network'));
    const { findByLabelText, findByText } = await renderRoute();

    await fireEvent.press(await findByLabelText('알림 다시 불러오기'));

    expect(await findByText('UX러버 팀이 나를 초대했어요')).toBeTruthy();
    expect(mockGetNotifications).toHaveBeenCalledTimes(2);
  });
});
