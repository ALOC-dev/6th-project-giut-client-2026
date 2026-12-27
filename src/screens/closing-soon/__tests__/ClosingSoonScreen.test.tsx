import { act, fireEvent, render, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Contest } from '@/screens/contests/contest';
import { toLocalIsoDate } from '@/utils/date';

import { ClosingSoonScreen } from '../ClosingSoonScreen';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const contest = (id: string, title: string, days: number): Contest => ({
  id,
  org: '서울특별시',
  title,
  deadline: toLocalIsoDate(new Date(), days),
  category: 'AI_DATA',
  activityType: 'COMPETITION',
  status: 'OPEN',
  teamCount: 3,
  views: 1820,
  scraps: 212,
  activityFrom: null,
  activityTo: null,
});

type Props = Partial<Parameters<typeof ClosingSoonScreen>[0]>;

async function renderScreen(props: Props = {}) {
  const onRetry = jest.fn();
  const onLoadMore = jest.fn();
  const screen = await render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <ClosingSoonScreen
        contests={[]}
        total={0}
        scrappedIds={new Set()}
        isError={false}
        onRetry={onRetry}
        hasNextPage={false}
        isFetchingNextPage={false}
        loadMoreError={false}
        onLoadMore={onLoadMore}
        {...props}
      />
    </SafeAreaProvider>,
  );
  return { ...screen, onRetry, onLoadMore };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('ClosingSoonScreen', () => {
  it('shows loading, then lets you try again when loading fails', async () => {
    const loading = await renderScreen({ contests: undefined });
    expect(loading.getByLabelText('마감 임박 공모전 불러오는 중')).toBeTruthy();

    const failed = await renderScreen({ contests: undefined, isError: true });
    await fireEvent.press(failed.getByRole('button', { name: '마감 임박 공모전 다시 불러오기' }));
    expect(failed.onRetry).toHaveBeenCalledTimes(1);
  });

  it('says so when nothing closes within a week', async () => {
    const { getByText } = await renderScreen();

    expect(getByText('0건')).toBeTruthy();
    expect(getByText('일주일 내 마감되는 공고가 없어요')).toBeTruthy();
  });

  it('shows the total and marks only today as closing today', async () => {
    const { getByText, getAllByText, getByRole } = await renderScreen({
      contests: [
        contest('1', '오늘 마감 A', 0),
        contest('2', '오늘 마감 B', 0),
        contest('3', '내일 마감', 1),
      ],
      total: 7,
    });

    expect(getByText('7건')).toBeTruthy();
    // "오늘 마감" 글자는 오늘 묶음 위에 한 번만
    expect(getAllByText('오늘 마감')).toHaveLength(1);
    expect(getByRole('button', { name: /^오늘 마감 A, 서울특별시, 오늘 마감/ })).toBeTruthy();
    expect(
      getByRole('button', { name: /^내일 마감, 서울특별시, \d+\.\d+ \(.\) 마감/ }),
    ).toBeTruthy();
  });

  it('opens the contest detail', async () => {
    const { getByRole } = await renderScreen({ contests: [contest('31', '데이터 공모전', 2)] });

    await fireEvent.press(getByRole('button', { name: /^데이터 공모전/ }));

    expect(router.push).toHaveBeenCalledWith({ pathname: '/contest/[id]', params: { id: '31' } });
  });

  it('loads the next page at the end only while there is one', async () => {
    const withNext = await renderScreen({
      contests: [contest('1', 'A', 0)],
      total: 30,
      hasNextPage: true,
    });
    await fireEvent(withNext.getByTestId('closing-soon-list'), 'endReached');
    expect(withNext.onLoadMore).toHaveBeenCalledTimes(1);

    const last = await renderScreen({ contests: [contest('1', 'A', 0)], total: 1 });
    await fireEvent(last.getByTestId('closing-soon-list'), 'endReached');
    expect(last.onLoadMore).not.toHaveBeenCalled();
  });

  it('scraps from the card without opening the contest', async () => {
    const onToggleScrap = jest.fn();
    const { getByRole } = await renderScreen({
      contests: [contest('1', 'A', 0), contest('2', 'B', 1)],
      scrappedIds: new Set(['2']),
      onToggleScrap,
    });

    await fireEvent.press(getByRole('button', { name: '스크랩' }));

    expect(onToggleScrap).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }));
    // 스크린리더가 스크랩 버튼에 따로 갈 수 있게, 카드 버튼 밖에 있어요
    expect(
      within(getByRole('button', { name: /^A, / })).queryByRole('button', { name: '스크랩' }),
    ).toBeNull();
    expect(router.push).not.toHaveBeenCalled();
    expect(getByRole('button', { name: '스크랩 해제' }).props.accessibilityState).toMatchObject({
      selected: true,
    });
  });

  it('moves "closing today" to the next day after midnight', async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 12, 23, 59, 50) });
    try {
      const tomorrow = { ...contest('1', '내일 마감', 0), deadline: '2026-11-13' };
      const { queryByText, getByText } = await renderScreen({ contests: [tomorrow], total: 1 });
      expect(queryByText('오늘 마감')).toBeNull();
      expect(getByText('11.12(목) ~ 11.18(수)')).toBeTruthy();

      await act(async () => {
        jest.advanceTimersByTime(15_000);
      });

      expect(getByText('오늘 마감')).toBeTruthy();
      expect(getByText('11.13(금) ~ 11.19(목)')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('stops loading more by itself after a failure and lets you try again', async () => {
    const { getByTestId, getByRole, getByText, onLoadMore } = await renderScreen({
      contests: [contest('1', 'A', 0)],
      total: 30,
      hasNextPage: true,
      loadMoreError: true,
    });

    // 끝에 머물러 있어도 실패한 요청을 되풀이하지 않아요
    await fireEvent(getByTestId('closing-soon-list'), 'endReached');
    expect(onLoadMore).not.toHaveBeenCalled();

    expect(getByText('더 불러오지 못했어요')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: '마감 임박 공모전 더 불러오기' }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });
});
