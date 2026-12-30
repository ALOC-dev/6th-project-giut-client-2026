import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Contest } from '@/screens/contests/contest';

import { RecommendationScreen } from '../RecommendationScreen';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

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

const contests = [1, 2, 3, 4].map(contestOf);

const renderScreen = (props: Partial<Parameters<typeof RecommendationScreen>[0]> = {}) =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <RecommendationScreen
        userName="김민재"
        contests={contests}
        isError={false}
        onRetry={jest.fn()}
        hasNextPage={false}
        isFetchingNextPage={false}
        loadMoreError={false}
        onLoadMore={jest.fn()}
        scrappedIds={new Set()}
        onToggleScrap={jest.fn()}
        onPressContest={jest.fn()}
        {...props}
      />
    </SafeAreaProvider>,
  );

describe('RecommendationScreen', () => {
  it('shows the title with the name and the recommended contests', async () => {
    const { getByRole, getByText } = await renderScreen();

    expect(getByRole('header', { name: '김민재님을 위한\n추천 공모전' })).toBeTruthy();
    expect(getByText(contests[0].title)).toBeTruthy();
    // 홈과 달리 3개로 자르지 않아요
    expect(getByText(contests[3].title)).toBeTruthy();
  });

  it('shows a plain title without a profile', async () => {
    const { getByRole } = await renderScreen({ userName: undefined });

    expect(getByRole('header', { name: '추천 공모전' })).toBeTruthy();
  });

  it('opens a contest', async () => {
    const onPressContest = jest.fn();
    const { getByText } = await renderScreen({ onPressContest });

    await fireEvent.press(getByText(contests[1].title));

    expect(onPressContest).toHaveBeenCalledWith(contests[1]);
  });

  it('shows the saved bookmarks from the server and sends the pressed card', async () => {
    const onToggleScrap = jest.fn();
    const { getAllByRole } = await renderScreen({
      contests: [contests[0], contests[1]],
      scrappedIds: new Set([contests[1].id]),
      onToggleScrap,
    });

    expect(getAllByRole('button', { name: '스크랩' })).toHaveLength(1);
    expect(getAllByRole('button', { name: '스크랩 해제' })).toHaveLength(1);

    await fireEvent.press(getAllByRole('button', { name: '스크랩' })[0]);
    expect(onToggleScrap).toHaveBeenCalledWith(contests[0]);
  });

  it('shows a guide when there is nothing to recommend', async () => {
    const { getByText } = await renderScreen({ contests: [] });

    expect(getByText('김민재님을 위한 공모전이 아직 없어요')).toBeTruthy();
  });

  it('shows loading, then a retry button when the first page failed', async () => {
    const onRetry = jest.fn();
    const { getByLabelText, rerender, getByRole } = await renderScreen({ contests: undefined });
    expect(getByLabelText('추천 공모전 불러오는 중')).toBeTruthy();

    await rerender(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <RecommendationScreen
          contests={undefined}
          isError
          onRetry={onRetry}
          hasNextPage={false}
          isFetchingNextPage={false}
          loadMoreError={false}
          onLoadMore={jest.fn()}
          scrappedIds={new Set()}
          onToggleScrap={jest.fn()}
          onPressContest={jest.fn()}
        />
      </SafeAreaProvider>,
    );
    await fireEvent.press(getByRole('button', { name: '추천 공모전 다시 불러오기' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('loads the next page at the end, but not while loading or after a failure', async () => {
    const onLoadMore = jest.fn();
    const { getByTestId, rerender } = await renderScreen({ hasNextPage: true, onLoadMore });

    await fireEvent(getByTestId('recommendation-list'), 'endReached');
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    for (const blocked of [
      { isFetchingNextPage: true, loadMoreError: false },
      { isFetchingNextPage: false, loadMoreError: true },
    ]) {
      await rerender(
        <SafeAreaProvider initialMetrics={SAFE_AREA}>
          <RecommendationScreen
            contests={contests}
            isError={false}
            onRetry={jest.fn()}
            hasNextPage
            onLoadMore={onLoadMore}
            scrappedIds={new Set()}
            onToggleScrap={jest.fn()}
            onPressContest={jest.fn()}
            {...blocked}
          />
        </SafeAreaProvider>,
      );
      await fireEvent(getByTestId('recommendation-list'), 'endReached');
    }
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('shows a spinner while loading more, and a retry button when it failed', async () => {
    const onLoadMore = jest.fn();
    const { getByLabelText, getByRole, rerender } = await renderScreen({
      hasNextPage: true,
      isFetchingNextPage: true,
    });
    expect(getByLabelText('더 불러오는 중')).toBeTruthy();

    await rerender(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <RecommendationScreen
          contests={contests}
          isError={false}
          onRetry={jest.fn()}
          hasNextPage
          isFetchingNextPage={false}
          loadMoreError
          onLoadMore={onLoadMore}
          scrappedIds={new Set()}
          onToggleScrap={jest.fn()}
          onPressContest={jest.fn()}
        />
      </SafeAreaProvider>,
    );
    await fireEvent.press(getByRole('button', { name: '추천 공모전 더 불러오기' }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });
});
