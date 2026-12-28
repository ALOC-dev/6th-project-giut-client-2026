import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RecommendationScreen } from '../RecommendationScreen';
import { createRecommendationMocks, getRecommendedContests } from '../recommendations';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const contests = getRecommendedContests(createRecommendationMocks());

const renderScreen = (props: Partial<Parameters<typeof RecommendationScreen>[0]> = {}) =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <RecommendationScreen
        userName="김민재"
        contests={contests}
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

  it('shows a guide when there is nothing to recommend', async () => {
    const { getByText } = await renderScreen({ contests: [] });

    expect(getByText('김민재님을 위한 공모전이 아직 없어요')).toBeTruthy();
  });
});
