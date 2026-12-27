import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { color } from '@/theme';

import { MyPageScreen } from '../MyPageScreen';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const summary = {
  portfolioCount: 0,
  showcaseCount: 0,
  myTeamCount: 0,
  scrapCount: 0,
  competitionScrapCount: 0,
  teamScrapCount: 0,
  receivedProposalCount: 0,
  receivedRecommendationCount: 0,
  collaborationCount: 0,
};

describe('MyPageScreen', () => {
  it('refreshes by pulling down with the blue spinner', async () => {
    const onRefresh = jest.fn();
    const { getByTestId } = await render(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <MyPageScreen
          myProfile={{ profileCompleted: false, universityVerified: false, profile: null, summary }}
          portfolioItems={[]}
          portfolioStatus="ready"
          onRetryPortfolio={jest.fn()}
          scraps={[]}
          onPressMenu={jest.fn()}
          onPressCreateProfile={jest.fn()}
          onPressEditProfile={jest.fn()}
          onPressEditPortfolio={jest.fn()}
          onPressPortfolio={jest.fn()}
          onPressEditActivity={jest.fn()}
          onPressScrap={jest.fn()}
          refreshing
          onRefresh={onRefresh}
        />
      </SafeAreaProvider>,
    );

    // 테스트 환경의 RefreshControl은 속성을 그리지 않아서, 스크롤에 넘긴 요소의 속성을 봐요
    const refreshControl = getByTestId('mypage-scroll').props.refreshControl;
    expect(refreshControl.props).toMatchObject({
      refreshing: true,
      tintColor: color.brand,
      colors: [color.brand],
    });
    refreshControl.props.onRefresh();
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});
