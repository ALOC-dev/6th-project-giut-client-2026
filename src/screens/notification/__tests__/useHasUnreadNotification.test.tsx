import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useHasUnreadNotification } from '../useHasUnreadNotification';

const mockGetUnreadCount = jest.fn();
jest.mock('@/api/notification/notificationApi', () => ({
  getUnreadNotificationCount: () => mockGetUnreadCount(),
}));

// 화면을 다시 볼 때를 테스트에서 직접 불러요
let mockFocus: (() => void) | undefined;
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    useFocusEffect: (effect: () => void) => {
      mockFocus = effect;
      useEffect(() => effect(), [effect]);
    },
  };
});

const queryClients: QueryClient[] = [];

function renderBell() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  queryClients.push(queryClient);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useHasUnreadNotification(), { wrapper });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockFocus = undefined;
});

afterEach(() => {
  queryClients.splice(0).forEach((queryClient) => queryClient.clear());
});

describe('useHasUnreadNotification', () => {
  it('is on only while the server has unread notifications', async () => {
    mockGetUnreadCount.mockResolvedValue(3);
    const { result } = await renderBell();

    await waitFor(() => expect(result.current).toBe(true));
    // 처음 볼 때는 한 번만 받아요
    expect(mockGetUnreadCount).toHaveBeenCalledTimes(1);
  });

  it('checks again each time the screen is seen again', async () => {
    mockGetUnreadCount.mockResolvedValue(0);
    const { result } = await renderBell();
    await waitFor(() => expect(mockGetUnreadCount).toHaveBeenCalledTimes(1));
    expect(result.current).toBe(false);

    // 다른 화면에 있는 동안 새 알림이 왔어요
    mockGetUnreadCount.mockResolvedValue(1);
    await act(async () => {
      mockFocus?.();
    });

    await waitFor(() => expect(result.current).toBe(true));
    expect(mockGetUnreadCount).toHaveBeenCalledTimes(2);
  });
});
