import { act, fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import SearchRoute from '../search';

const mockDismissTo = jest.fn();
const mockNavigate = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    dismissTo: (href: unknown) => mockDismissTo(href),
    navigate: (href: unknown) => mockNavigate(href),
    push: (href: unknown) => mockPush(href),
  },
}));
jest.mock('@/api', () => ({ useTopCompetitions: () => ({ data: undefined }) }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

describe('SearchRoute', () => {
  it('goes back to the existing contest tab instead of stacking a new one', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(1000);
    const { getByLabelText } = await render(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <SearchRoute />
      </SafeAreaProvider>,
    );

    await fireEvent.changeText(getByLabelText('공모전 검색'), 'UX');
    await act(async () => {
      await fireEvent(getByLabelText('공모전 검색'), 'submitEditing');
    });

    expect(mockDismissTo).toHaveBeenCalledWith({
      pathname: '/contest',
      params: { activity: 'ALL', keyword: 'UX', key: '1000' },
    });
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });
});
