import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import NotificationsRoute from '../notifications';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const renderRoute = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <NotificationsRoute />
      </SafeAreaProvider>
    </QueryClientProvider>,
  );

describe('NotificationsRoute', () => {
  it('reads a notification when pressed', async () => {
    const { getByText, getByRole } = await renderRoute();
    expect(getByText('4개')).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: /모아이 팀이 지원을 수락했어요/ }));

    await waitFor(() => expect(getByText('3개')).toBeTruthy());
  });

  it('hides the buttons after accepting an invitation', async () => {
    const { getAllByRole, getByText } = await renderRoute();
    expect(getAllByRole('button', { name: '수락하기' })).toHaveLength(2);

    await fireEvent.press(getAllByRole('button', { name: '수락하기' })[0]);

    await waitFor(() => expect(getAllByRole('button', { name: '수락하기' })).toHaveLength(1));
    expect(getByText('3개')).toBeTruthy();
  });

  it('reads everything at once', async () => {
    const { getByRole, getByText } = await renderRoute();

    await fireEvent.press(getByRole('button', { name: '모두 읽음' }));

    await waitFor(() => expect(getByText('0개')).toBeTruthy());
    expect(getByRole('button', { name: '모두 읽음' }).props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
  });
});
