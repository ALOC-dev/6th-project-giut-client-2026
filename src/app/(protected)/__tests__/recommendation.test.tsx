import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Contest } from '@/screens/contests/contest';

import RecommendationRoute from '../recommendation';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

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

const mockFetchNextPage = jest.fn();
const mockToggleScrap = jest.fn();
jest.mock('@/api', () => ({
  useToggleRecommendedScrap: () => mockToggleScrap,
  useRecommendedCompetitions: () => ({
    data: {
      pages: [
        { contests: [contestOf(1), contestOf(2)], scrappedIds: ['2'] },
        { contests: [contestOf(3)], scrappedIds: [] },
      ],
    },
    isError: false,
    refetch: jest.fn(),
    hasNextPage: true,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    fetchNextPage: mockFetchNextPage,
  }),
}));
jest.mock('@/api/profile', () => ({
  useMyProfile: () => ({ data: { profile: { nickname: '김민재' } } }),
}));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

describe('RecommendationRoute', () => {
  it('shows every received page and loads the next one at the end', async () => {
    const { getByText, getByTestId } = await render(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <RecommendationRoute />
      </SafeAreaProvider>,
    );

    expect(getByText('추천 공모전 1')).toBeTruthy();
    expect(getByText('추천 공모전 3')).toBeTruthy();

    await fireEvent(getByTestId('recommendation-list'), 'endReached');
    expect(mockFetchNextPage).toHaveBeenCalledTimes(1);
  });

  it('shows the saved bookmarks and sends the next scrap state', async () => {
    const { getAllByRole } = await render(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <RecommendationRoute />
      </SafeAreaProvider>,
    );

    await fireEvent.press(getAllByRole('button', { name: '스크랩 해제' })[0]);
    expect(mockToggleScrap).toHaveBeenCalledWith('2', false);
  });
});
