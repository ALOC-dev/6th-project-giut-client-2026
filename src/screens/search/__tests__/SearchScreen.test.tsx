import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Contest } from '@/screens/contests/contest';

import { SearchScreen } from '../SearchScreen';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const contest = (id: string, title: string) => ({ id, title }) as Contest;

type Props = Partial<Parameters<typeof SearchScreen>[0]>;

async function renderScreen(props: Props = {}) {
  const handlers = {
    onRemoveRecent: jest.fn(),
    onClearRecent: jest.fn(),
    onSearch: jest.fn(),
    onPressContest: jest.fn(),
    onBack: jest.fn(),
  };
  const screen = await render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <SearchScreen recentSearches={[]} topContests={undefined} {...handlers} {...props} />
    </SafeAreaProvider>,
  );
  return { ...screen, ...handlers };
}

describe('SearchScreen', () => {
  it('searches with the trimmed keyword and skips an empty one', async () => {
    const { getByLabelText, onSearch } = await renderScreen();
    const input = getByLabelText('공모전 검색');

    await fireEvent.changeText(input, '   ');
    await fireEvent(input, 'submitEditing');
    expect(onSearch).not.toHaveBeenCalled();

    await fireEvent.changeText(input, '  서울시 ');
    await fireEvent(input, 'submitEditing');
    expect(onSearch).toHaveBeenCalledWith('서울시');
  });

  it('opens empty and clears the typed keyword', async () => {
    const { getByLabelText, getByRole } = await renderScreen();

    expect(getByLabelText('공모전 검색').props.value).toBe('');
    await fireEvent.changeText(getByLabelText('공모전 검색'), 'UX');
    await fireEvent.press(getByRole('button', { name: '검색어 지우기' }));
    expect(getByLabelText('공모전 검색').props.value).toBe('');
  });

  it('searches again, removes one, or clears the recent searches', async () => {
    const { getByRole, onSearch, onRemoveRecent, onClearRecent } = await renderScreen({
      recentSearches: ['서울시', 'UX 디자인'],
    });

    await fireEvent.press(getByRole('button', { name: 'UX 디자인 검색' }));
    expect(onSearch).toHaveBeenCalledWith('UX 디자인');

    await fireEvent.press(getByRole('button', { name: '최근 검색 서울시 삭제' }));
    expect(onRemoveRecent).toHaveBeenCalledWith('서울시');

    await fireEvent.press(getByRole('button', { name: '최근 검색 전체 삭제' }));
    expect(onClearRecent).toHaveBeenCalledTimes(1);
  });

  it('hides the sections that have nothing to show', async () => {
    const { queryByText } = await renderScreen({ recentSearches: [], topContests: [] });

    expect(queryByText('최근 검색')).toBeNull();
    expect(queryByText('인기 공모전')).toBeNull();
  });

  it('shows the top contests by rank and opens one', async () => {
    const { getByRole, onPressContest } = await renderScreen({
      topContests: [contest('1', '데이터 공모전'), contest('2', '해커톤')],
    });

    await fireEvent.press(getByRole('button', { name: '인기 2위, 해커톤' }));

    expect(onPressContest).toHaveBeenCalledWith(contest('2', '해커톤'));
  });
});
