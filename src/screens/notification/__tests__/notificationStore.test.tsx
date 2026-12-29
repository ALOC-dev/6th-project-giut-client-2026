import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import {
  useHasUnreadNotification,
  useNotificationActions,
  useNotifications,
} from '../notificationStore';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const renderStore = async () => {
  const queryClient = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(
    () => ({
      state: useNotifications(),
      hasUnread: useHasUnreadNotification(),
      actions: useNotificationActions(),
    }),
    { wrapper },
  );
};

describe('notificationStore', () => {
  it('starts with the mock notifications right away', async () => {
    const { result } = await renderStore();

    expect(result.current.state.notifications.length).toBeGreaterThan(0);
    expect(result.current.state.answers).toEqual({});
    expect(result.current.hasUnread).toBe(true);
  });

  it('reads one notification', async () => {
    const { result } = await renderStore();
    const target = result.current.state.notifications.find((item) => !item.read)!;

    await act(() => result.current.actions.read(target));

    await waitFor(() => {
      const updated = result.current.state.notifications.find((item) => item.id === target.id)!;
      expect(updated.read).toBe(true);
      expect(updated.readAt).not.toBeNull();
    });
  });

  it('turns off the unread dot after reading all', async () => {
    const { result } = await renderStore();

    await act(() => result.current.actions.readAll());

    await waitFor(() => expect(result.current.hasUnread).toBe(false));
    expect(result.current.state.notifications.every((item) => item.read)).toBe(true);
  });

  it('remembers the answer and reads the notification', async () => {
    const { result } = await renderStore();
    const target = result.current.state.notifications.find((item) => item.type === 'TEAM_INVITED')!;

    await act(() => result.current.actions.respond(target, 'ACCEPT'));

    await waitFor(() => expect(result.current.state.answers).toEqual({ [target.id]: 'ACCEPT' }));
    expect(result.current.state.notifications.find((item) => item.id === target.id)!.read).toBe(
      true,
    );
  });
});
