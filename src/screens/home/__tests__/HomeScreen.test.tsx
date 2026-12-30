import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Contest } from '@/screens/contests/contest';
import { color } from '@/theme';

import { HomeScreen } from '../HomeScreen';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), navigate: jest.fn() } }));

const contestOf = (n: number): Contest => ({
  id: String(n),
  org: '서울특별시',
  title: `추천 공모전 ${n}`,
  deadline: '2099-01-01',
  category: 'AI_DATA',
  activityType: 'COMPETITION',
  status: 'OPEN',
  teamCount: 0,
  views: 1000 + n,
  scraps: 10 + n,
  activityFrom: null,
  activityTo: null,
});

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
          recommendedContests={[]}
          recommendationError={false}
          onRetryRecommendation={jest.fn()}
          recommendedScrappedIds={new Set()}
          onToggleRecommendationScrap={jest.fn()}
          deadlineContests={[]}
          deadlineError={false}
          onRetryDeadline={jest.fn()}
          onOpenClosingSoon={jest.fn()}
          onOpenRecommendation={jest.fn()}
          onOpenSearch={jest.fn()}
          onOpenNotifications={jest.fn()}
          hasUnreadNotification={false}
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

  it('keeps the recommendation section with a guide when there is nothing to recommend', async () => {
    const { getByText } = await render(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <HomeScreen
          userName="기웃"
          recommendedContests={[]}
          recommendationError={false}
          onRetryRecommendation={jest.fn()}
          recommendedScrappedIds={new Set()}
          onToggleRecommendationScrap={jest.fn()}
          deadlineContests={[]}
          deadlineError={false}
          onRetryDeadline={jest.fn()}
          onOpenClosingSoon={jest.fn()}
          onOpenRecommendation={jest.fn()}
          onOpenSearch={jest.fn()}
          onOpenNotifications={jest.fn()}
          hasUnreadNotification={false}
          refreshing={false}
          onRefresh={jest.fn()}
          onOpenContestList={jest.fn()}
        />
      </SafeAreaProvider>,
    );

    expect(getByText('기웃님을 위한 추천')).toBeTruthy();
    expect(getByText('기웃님을 위한 공모전이 아직 없어요')).toBeTruthy();
  });

  it('opens the search screen from the header search button', async () => {
    const onOpenSearch = jest.fn();
    const { getByRole } = await render(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <HomeScreen
          recommendedContests={[]}
          recommendationError={false}
          onRetryRecommendation={jest.fn()}
          recommendedScrappedIds={new Set()}
          onToggleRecommendationScrap={jest.fn()}
          deadlineContests={[]}
          deadlineError={false}
          onRetryDeadline={jest.fn()}
          onOpenClosingSoon={jest.fn()}
          onOpenRecommendation={jest.fn()}
          onOpenSearch={onOpenSearch}
          onOpenNotifications={jest.fn()}
          hasUnreadNotification={false}
          refreshing={false}
          onRefresh={jest.fn()}
          onOpenContestList={jest.fn()}
        />
      </SafeAreaProvider>,
    );

    await fireEvent.press(getByRole('button', { name: '검색' }));

    expect(onOpenSearch).toHaveBeenCalledTimes(1);
  });

  it('shows only the first three recommendations', async () => {
    const recommended = [1, 2, 3, 4].map(contestOf);
    const { getByText, queryByText } = await render(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <HomeScreen
          recommendedContests={recommended}
          recommendationError={false}
          onRetryRecommendation={jest.fn()}
          recommendedScrappedIds={new Set()}
          onToggleRecommendationScrap={jest.fn()}
          deadlineContests={[]}
          deadlineError={false}
          onRetryDeadline={jest.fn()}
          onOpenClosingSoon={jest.fn()}
          onOpenRecommendation={jest.fn()}
          onOpenSearch={jest.fn()}
          onOpenNotifications={jest.fn()}
          hasUnreadNotification={false}
          refreshing={false}
          onRefresh={jest.fn()}
          onOpenContestList={jest.fn()}
        />
      </SafeAreaProvider>,
    );

    expect(getByText(recommended[0].title)).toBeTruthy();
    expect(getByText(recommended[2].title)).toBeTruthy();
    expect(queryByText(recommended[3].title)).toBeNull();
  });

  it('opens the recommendation list from 더보기', async () => {
    const onOpenRecommendation = jest.fn();
    const { getByRole } = await render(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <HomeScreen
          recommendedContests={[]}
          recommendationError={false}
          onRetryRecommendation={jest.fn()}
          recommendedScrappedIds={new Set()}
          onToggleRecommendationScrap={jest.fn()}
          deadlineContests={[]}
          deadlineError={false}
          onRetryDeadline={jest.fn()}
          onOpenClosingSoon={jest.fn()}
          onOpenRecommendation={onOpenRecommendation}
          onOpenSearch={jest.fn()}
          onOpenNotifications={jest.fn()}
          hasUnreadNotification={false}
          refreshing={false}
          onRefresh={jest.fn()}
          onOpenContestList={jest.fn()}
        />
      </SafeAreaProvider>,
    );

    const more = getByRole('button', { name: '추천 공모전 더보기' });
    expect(more).toBeEnabled();
    await fireEvent.press(more);

    expect(onOpenRecommendation).toHaveBeenCalledTimes(1);
  });

  it('opens the notifications from the bell, showing the dot only with unread ones', async () => {
    const onOpenNotifications = jest.fn();
    const renderHome = (hasUnreadNotification: boolean) => (
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <HomeScreen
          recommendedContests={[]}
          recommendationError={false}
          onRetryRecommendation={jest.fn()}
          recommendedScrappedIds={new Set()}
          onToggleRecommendationScrap={jest.fn()}
          deadlineContests={[]}
          deadlineError={false}
          onRetryDeadline={jest.fn()}
          onOpenClosingSoon={jest.fn()}
          onOpenRecommendation={jest.fn()}
          onOpenSearch={jest.fn()}
          onOpenNotifications={onOpenNotifications}
          hasUnreadNotification={hasUnreadNotification}
          refreshing={false}
          onRefresh={jest.fn()}
          onOpenContestList={jest.fn()}
        />
      </SafeAreaProvider>
    );
    const { getByRole, queryByRole, rerender } = await render(renderHome(true));

    await fireEvent.press(getByRole('button', { name: '알림, 안 읽은 알림 있음' }));
    expect(onOpenNotifications).toHaveBeenCalledTimes(1);

    await rerender(renderHome(false));
    expect(getByRole('button', { name: '알림' })).toBeTruthy();
    expect(queryByRole('button', { name: '알림, 안 읽은 알림 있음' })).toBeNull();
  });

  it('shows the interest banner only when it is given, and hides it after closing', async () => {
    const renderHome = (withBanner: boolean) => (
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <HomeScreen
          recommendedContests={[]}
          recommendationError={false}
          onRetryRecommendation={jest.fn()}
          recommendedScrappedIds={new Set()}
          onToggleRecommendationScrap={jest.fn()}
          deadlineContests={[]}
          deadlineError={false}
          onRetryDeadline={jest.fn()}
          onOpenClosingSoon={jest.fn()}
          onOpenRecommendation={jest.fn()}
          onOpenSearch={jest.fn()}
          onOpenNotifications={jest.fn()}
          hasUnreadNotification={false}
          refreshing={false}
          onRefresh={jest.fn()}
          onOpenContestList={jest.fn()}
          interestBanner={
            withBanner
              ? { options: [], maxCount: 3, saving: false, onSubmit: jest.fn() }
              : undefined
          }
        />
      </SafeAreaProvider>
    );
    const { queryByText, getByLabelText, rerender } = await render(renderHome(false));
    expect(queryByText('관심 분야만 골라두면')).toBeNull();

    await rerender(renderHome(true));
    expect(queryByText('관심 분야만 골라두면')).toBeTruthy();

    await fireEvent.press(getByLabelText('배너 닫기'));
    expect(queryByText('관심 분야만 골라두면')).toBeNull();
  });

  it('shows loading, then a retry button when the recommendations failed', async () => {
    const onRetryRecommendation = jest.fn();
    const renderHome = (recommendationError: boolean) => (
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <HomeScreen
          recommendedContests={undefined}
          recommendationError={recommendationError}
          onRetryRecommendation={onRetryRecommendation}
          recommendedScrappedIds={new Set()}
          onToggleRecommendationScrap={jest.fn()}
          deadlineContests={[]}
          deadlineError={false}
          onRetryDeadline={jest.fn()}
          onOpenClosingSoon={jest.fn()}
          onOpenRecommendation={jest.fn()}
          onOpenSearch={jest.fn()}
          onOpenNotifications={jest.fn()}
          hasUnreadNotification={false}
          refreshing={false}
          onRefresh={jest.fn()}
          onOpenContestList={jest.fn()}
        />
      </SafeAreaProvider>
    );
    const { getByLabelText, getByRole, queryByText, rerender } = await render(renderHome(false));
    expect(getByLabelText('추천 공모전 불러오는 중')).toBeTruthy();
    // 받기 전에는 빈 목록 안내를 보여주지 않아요
    expect(queryByText('추천 공모전이 아직 없어요')).toBeNull();

    await rerender(renderHome(true));
    await fireEvent.press(getByRole('button', { name: '추천 공모전 다시 불러오기' }));
    expect(onRetryRecommendation).toHaveBeenCalledTimes(1);
  });
});
