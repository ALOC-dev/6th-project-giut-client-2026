import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { color } from '@/theme';

import { HomeScreen } from '../HomeScreen';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), navigate: jest.fn() } }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

describe('HomeScreen', () => {
  it('refreshes by pulling down with the blue spinner', async () => {
    const onRefresh = jest.fn();
    const { getByTestId } = await render(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <HomeScreen
          contests={[]}
          deadlineContests={[]}
          deadlineError={false}
          onRetryDeadline={jest.fn()}
          onOpenClosingSoon={jest.fn()}
          refreshing
          onRefresh={onRefresh}
          onOpenContestList={jest.fn()}
        />
      </SafeAreaProvider>,
    );

    // 테스트 환경의 RefreshControl은 속성을 그리지 않아서, 스크롤에 넘긴 요소의 속성을 봐요
    const refreshControl = getByTestId('home-scroll').props.refreshControl;
    expect(refreshControl.props).toMatchObject({
      refreshing: true,
      tintColor: color.brand,
      colors: [color.brand],
    });
    refreshControl.props.onRefresh();
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});
