import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { notificationKeys } from '@/api/notification';

import ContestListRoute from '../contest';

const mockGetCompetitions = jest.fn();
const mockSetParams = jest.fn();
const mockPush = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  router: {
    navigate: jest.fn(),
    push: (href: unknown) => mockPush(href),
    setParams: (params: unknown) => mockSetParams(params),
  },
  useLocalSearchParams: () => mockParams,
  useFocusEffect: () => undefined,
}));
jest.mock('@/api/notification/notificationApi', () => ({
  getUnreadNotificationCount: () => Promise.resolve(2),
}));
jest.mock('@/api', () => ({
  getCompetitions: (params: unknown) => mockGetCompetitions(params),
  setCompetitionScrap: jest.fn(),
  subscribeCompetitionChange: () => () => undefined,
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
let mockLocked = false;
const mockShowVerifyRequired = jest.fn();
jest.mock('@/verification', () => ({
  useVerificationLock: () => mockLocked,
  showVerifyRequired: () => mockShowVerifyRequired(),
}));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const page = (totalElements: number) => ({
  contests: [],
  scrappedIds: [],
  page: 0,
  totalElements,
  totalPages: 1,
  hasNext: false,
});

const lastQuery = () => mockGetCompetitions.mock.calls.at(-1)?.[0];

let queryClient: QueryClient;
// 종 버튼의 파란 점이 안 읽은 알림 수 캐시를 봐요
const QueryWrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

const renderRoute = () =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <ContestListRoute />
    </SafeAreaProvider>,
    { wrapper: QueryWrapper },
  );

beforeEach(() => {
  queryClient = new QueryClient();
  mockGetCompetitions.mockReset();
  mockGetCompetitions.mockResolvedValue(page(3));
  mockSetParams.mockReset();
  mockPush.mockReset();
  mockParams = {};
  mockLocked = false;
  mockShowVerifyRequired.mockReset();
});

describe('ContestListRoute search', () => {
  it('lists the contests for the keyword from the search screen', async () => {
    mockParams = { activity: 'ALL', keyword: ' UX ', key: '1' };
    const { findByText, getByText } = await renderRoute();

    expect(await findByText("'UX'")).toBeTruthy();
    expect(getByText(/검색 결과/)).toBeTruthy();
    expect(mockGetCompetitions).toHaveBeenCalledTimes(1);
    expect(lastQuery()).toMatchObject({ page: 0, keyword: 'UX', activityType: undefined });
    expect(mockSetParams).toHaveBeenCalledWith({
      activity: undefined,
      keyword: undefined,
      key: undefined,
    });
  });

  it('hides the count until the new tab is loaded', async () => {
    const { container, findByText, getByRole, queryByText } = await renderRoute();
    expect(await findByText(/총/)).toBeTruthy();

    let finish: (value: unknown) => void = () => undefined;
    mockGetCompetitions.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    await fireEvent.press(getByRole('tab', { name: '해커톤' }));
    expect(queryByText(/총/)).toBeNull();
    expect(queryByText('-')).toBeNull();
    // 빈 글자가 남으면 스크린리더가 읽을 것 없이 멈춰요
    const [list] = container.queryAll((node) => Boolean(node.props.refreshControl));
    expect(
      list.queryAll((node) => node.type === 'Text' && node.children.length === 0),
    ).toHaveLength(0);

    await act(async () => finish(page(5)));
    expect(await findByText('5')).toBeTruthy();
  });

  it('does not say 0 when loading fails', async () => {
    mockGetCompetitions.mockRejectedValue(new Error('network'));
    const { findByText, queryByText } = await renderRoute();

    expect(await findByText('공모전을 불러오지 못했어요')).toBeTruthy();
    expect(queryByText(/총/)).toBeNull();
    expect(queryByText('0')).toBeNull();
  });

  it('keeps the error, not 0, while pulling to refresh after a failure', async () => {
    mockGetCompetitions.mockRejectedValueOnce(new Error('network'));
    const { container, findByText, getByText, queryByText } = await renderRoute();
    await findByText('공모전을 불러오지 못했어요');

    let finish: (value: unknown) => void = () => undefined;
    mockGetCompetitions.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    // 테스트 환경의 RefreshControl은 속성을 그리지 않아서, 목록에 넘긴 요소의 속성을 봐요
    const [list] = container.queryAll((node) => Boolean(node.props.refreshControl));
    await act(async () => list.props.refreshControl.props.onRefresh());
    expect(getByText('공모전을 불러오지 못했어요')).toBeTruthy();
    expect(queryByText('0')).toBeNull();

    await act(async () => finish(page(5)));
    expect(await findByText('5')).toBeTruthy();
    expect(queryByText('공모전을 불러오지 못했어요')).toBeNull();
  });

  it('shows only the last tab when tabs are pressed quickly', async () => {
    const { findByText, getByRole, queryByText } = await renderRoute();
    await findByText(/총/);

    const finish: Record<string, (value: unknown) => void> = {};
    mockGetCompetitions.mockImplementation(
      ({ activityType }) => new Promise((resolve) => (finish[activityType] = resolve)),
    );
    await fireEvent.press(getByRole('tab', { name: '공모전' }));
    await fireEvent.press(getByRole('tab', { name: '해커톤' }));
    await act(async () => finish.HACKATHON(page(5)));
    await act(async () => finish.CONTEST(page(0)));

    expect(await findByText('5')).toBeTruthy();
    expect(queryByText('0')).toBeNull();
  });

  it('keeps the keyword when another tab is picked', async () => {
    mockParams = { activity: 'ALL', keyword: 'UX', key: '1' };
    const { findByText, getByRole } = await renderRoute();
    await findByText("'UX'");

    await fireEvent.press(getByRole('tab', { name: '경진대회' }));

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({ keyword: 'UX', activityType: 'COMPETITION' }),
    );
  });

  it('clears only the keyword with the ✕ button', async () => {
    mockParams = { activity: 'ALL', keyword: 'UX', key: '1' };
    const { findByText, getByRole, queryByText } = await renderRoute();
    await findByText("'UX'");

    await fireEvent.press(getByRole('button', { name: "'UX' 검색 취소" }));

    await waitFor(() => expect(lastQuery()).toMatchObject({ keyword: undefined }));
    expect(queryByText("'UX'")).toBeNull();
    expect(await findByText(/총/)).toBeTruthy();
  });

  it('shows the empty message for the keyword', async () => {
    mockGetCompetitions.mockResolvedValue(page(0));
    mockParams = { activity: 'ALL', keyword: 'UX', key: '1' };
    const { findByText } = await renderRoute();

    expect(await findByText("'UX'에 대한 결과가 없어요")).toBeTruthy();
  });

  it('searches again when a new keyword comes in while the tab is open', async () => {
    const screen = await renderRoute();
    await waitFor(() => expect(mockGetCompetitions).toHaveBeenCalledTimes(1));
    expect(lastQuery()).toMatchObject({ keyword: undefined });

    mockParams = { activity: 'ALL', keyword: '해커톤', key: '2' };
    await act(async () => {
      await screen.rerender(
        <SafeAreaProvider initialMetrics={SAFE_AREA}>
          <ContestListRoute />
        </SafeAreaProvider>,
      );
    });

    await waitFor(() => expect(lastQuery()).toMatchObject({ keyword: '해커톤' }));
    expect(await screen.findByText("'해커톤'")).toBeTruthy();
  });

  it('drops the search when home opens a category', async () => {
    mockParams = { activity: 'ALL', keyword: 'UX', key: '1' };
    const screen = await renderRoute();
    await screen.findByText("'UX'");

    mockParams = { activity: 'COMPETITION', key: '2' };
    await act(async () => {
      await screen.rerender(
        <SafeAreaProvider initialMetrics={SAFE_AREA}>
          <ContestListRoute />
        </SafeAreaProvider>,
      );
    });

    await waitFor(() =>
      expect(lastQuery()).toMatchObject({ keyword: undefined, activityType: 'COMPETITION' }),
    );
    expect(screen.queryByText("'UX'")).toBeNull();
  });

  it('opens an empty search screen from the header search button', async () => {
    mockParams = { activity: 'ALL', keyword: 'UX', key: '1' };
    const { findByText, getByRole } = await renderRoute();
    await findByText("'UX'");

    await fireEvent.press(getByRole('button', { name: '검색' }));

    expect(mockPush).toHaveBeenCalledWith('/search');
  });
});

describe('ContestListRoute notification bell', () => {
  it('asks for verification instead of opening the notifications', async () => {
    mockLocked = true;
    const screen = await renderRoute();

    await fireEvent.press(await screen.findByRole('button', { name: '알림, 학생 인증 필요' }));

    expect(mockShowVerifyRequired).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('opens the notifications, and drops the dot once everything is read', async () => {
    const screen = await renderRoute();
    await waitFor(() => expect(mockGetCompetitions).toHaveBeenCalled());

    await fireEvent.press(await screen.findByRole('button', { name: '알림, 안 읽은 알림 있음' }));
    expect(mockPush).toHaveBeenCalledWith('/notifications');

    await act(() => {
      queryClient.setQueryData(notificationKeys.unreadCount(), 0);
    });

    await waitFor(() => expect(screen.getByRole('button', { name: '알림' })).toBeTruthy());
  });
});
