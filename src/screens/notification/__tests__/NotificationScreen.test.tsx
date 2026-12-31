import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { AppNotification } from '../notification';
import { NotificationScreen } from '../NotificationScreen';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const now = new Date();
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();

const notification = (overrides: Partial<AppNotification>): AppNotification => ({
  id: 1,
  type: 'SYSTEM',
  title: '제목',
  body: '',
  actionPath: null,
  payload: {},
  read: false,
  readAt: null,
  createdAt: minutesAgo(1),
  ...overrides,
});

const list = [
  notification({ id: 1, type: 'TEAM_INVITED', title: '팀 초대 알림', createdAt: minutesAgo(1) }),
  notification({
    id: 2,
    type: 'COMPETITION_DEADLINE_SOON',
    title: '마감 알림',
    createdAt: minutesAgo(2),
  }),
  notification({
    id: 3,
    type: 'TEAM_APPLICATION_ACCEPTED',
    title: '지원 수락 알림',
    read: true,
    createdAt: minutesAgo(3 * 24 * 60),
  }),
  notification({ id: 4, type: 'SYSTEM', title: '공지 알림', createdAt: minutesAgo(3 * 24 * 60) }),
];

const renderScreen = (props: Partial<Parameters<typeof NotificationScreen>[0]> = {}) =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <NotificationScreen notifications={list} onReadAll={jest.fn()} {...props} />
    </SafeAreaProvider>,
  );

describe('NotificationScreen', () => {
  it('shows the unread count and tabs with unread counts', async () => {
    const { getByRole, getByText } = await renderScreen();

    expect(getByRole('header', { name: '알림' })).toBeTruthy();
    expect(getByText('3개')).toBeTruthy();
    expect(getByRole('tab', { name: '전체, 안 읽은 알림 3개' }).props.accessibilityState).toEqual(
      expect.objectContaining({ selected: true }),
    );
    expect(getByRole('tab', { name: '팀, 안 읽은 알림 1개' })).toBeTruthy();
    expect(getByRole('tab', { name: '공모전, 안 읽은 알림 1개' })).toBeTruthy();
  });

  it('groups notifications under today and earlier dates', async () => {
    const { getByText } = await renderScreen();

    expect(getByText('오늘')).toBeTruthy();
    expect(getByText('팀 초대 알림')).toBeTruthy();
    expect(getByText('공지 알림')).toBeTruthy();
  });

  it('shows only the notifications of the chosen tab', async () => {
    const { getByRole, getByText, queryByText } = await renderScreen();

    await fireEvent.press(getByRole('tab', { name: '팀, 안 읽은 알림 1개' }));

    expect(getByText('팀 초대 알림')).toBeTruthy();
    expect(getByText('지원 수락 알림')).toBeTruthy();
    expect(queryByText('마감 알림')).toBeNull();
    expect(queryByText('공지 알림')).toBeNull();

    await fireEvent.press(getByRole('tab', { name: '공모전, 안 읽은 알림 1개' }));

    expect(getByText('마감 알림')).toBeTruthy();
    expect(queryByText('팀 초대 알림')).toBeNull();
  });

  it('reads all, and disables the button when nothing is unread', async () => {
    const onReadAll = jest.fn();
    const { getByRole, rerender } = await renderScreen({ onReadAll });

    await fireEvent.press(getByRole('button', { name: '모두 읽음' }));
    expect(onReadAll).toHaveBeenCalledTimes(1);

    const read = list.map((item) => ({ ...item, read: true }));
    await rerender(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <NotificationScreen notifications={read} onReadAll={onReadAll} />
      </SafeAreaProvider>,
    );

    expect(getByRole('button', { name: '모두 읽음' }).props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
    expect(getByRole('tab', { name: '전체' })).toBeTruthy();
  });

  it('shows the server unread count, which includes pages not loaded yet', async () => {
    const { getByRole, getByText } = await renderScreen({ unreadCount: 7 });

    expect(getByText('7개')).toBeTruthy();
    expect(getByRole('tab', { name: '전체, 안 읽은 알림 7개' })).toBeTruthy();
    // 팀, 공모전 탭은 받은 알림에서 세요
    expect(getByRole('tab', { name: '팀, 안 읽은 알림 1개' })).toBeTruthy();
    expect(getByRole('button', { name: '모두 읽음' }).props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: false }),
    );
  });

  it('shows loading, then an error with retry, before the first page', async () => {
    const onRetry = jest.fn();
    const loading = await renderScreen({ notifications: undefined });
    expect(loading.getByLabelText('알림 불러오는 중')).toBeTruthy();

    await loading.rerender(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <NotificationScreen
          notifications={undefined}
          isError
          onRetry={onRetry}
          onReadAll={jest.fn()}
        />
      </SafeAreaProvider>,
    );
    expect(loading.getByText('알림을 불러오지 못했어요')).toBeTruthy();

    await fireEvent.press(loading.getByLabelText('알림 다시 불러오기'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('loads the next page right away when the chosen tab has nothing yet', async () => {
    const onLoadMore = jest.fn();
    const { getByRole, queryByText } = await renderScreen({
      notifications: [list[0]],
      hasNextPage: true,
      onLoadMore,
    });
    expect(onLoadMore).not.toHaveBeenCalled();

    await fireEvent.press(getByRole('tab', { name: '공모전' }));

    expect(onLoadMore).toHaveBeenCalledTimes(1);
    // 더 받을 페이지가 있으면 아직 비었다고 하지 않아요
    expect(queryByText('공모전 알림이 없어요')).toBeNull();
  });

  it('shows the loading and retry at the end of the list', async () => {
    const onLoadMore = jest.fn();
    const loading = await renderScreen({ hasNextPage: true, isFetchingNextPage: true, onLoadMore });
    expect(loading.getByLabelText('더 불러오는 중')).toBeTruthy();

    await loading.rerender(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <NotificationScreen
          notifications={list}
          hasNextPage
          loadMoreError
          onLoadMore={onLoadMore}
          onReadAll={jest.fn()}
        />
      </SafeAreaProvider>,
    );
    await fireEvent.press(loading.getByLabelText('알림 더 불러오기'));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('hides the buttons without a result for notifications whose state is unknown yet', async () => {
    const { queryByRole, queryByText } = await renderScreen({
      onRespond: jest.fn(),
      hiddenActionIds: new Set([1]),
    });

    expect(queryByRole('button', { name: '수락하기' })).toBeNull();
    expect(queryByText('수락했어요')).toBeNull();
    expect(queryByText('거절했어요')).toBeNull();
  });

  it('shows a guide for an empty tab', async () => {
    const { getByRole, getByText } = await renderScreen({
      notifications: [list[0]],
    });

    await fireEvent.press(getByRole('tab', { name: '공모전' }));

    expect(getByText('공모전 알림이 없어요')).toBeTruthy();
  });
});
