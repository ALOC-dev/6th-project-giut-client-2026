import { act, fireEvent, render } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Contest } from '@/screens/contests/contest';

import HomeRoute from '../index';

jest.mock('@/push', () => ({
  previewInAppNotice: jest.fn(),
  unregisterForPushNotifications: jest.fn(),
}));
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
let mockLocked = false;
const mockShowVerifyRequired = jest.fn();
jest.mock('@/verification', () => ({
  useVerificationStatus: () => (mockLocked ? 'locked' : 'open'),
  showVerifyRequired: () => mockShowVerifyRequired(),
  VerifyLockCard: () => null,
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), navigate: jest.fn() } }));
jest.mock('@/auth', () => ({ clearAuthTokens: jest.fn() }));
jest.mock('@/screens/notification', () => ({ useHasUnreadNotification: () => false }));
jest.mock('@/screens/onboarding/introStorage', () => ({ resetIntroSeen: jest.fn() }));
jest.mock('@/screens/home-guide', () => ({
  useHomeGuide: () => ({ visible: false, show: jest.fn(), finish: jest.fn() }),
}));

const options = [
  { id: 1, type: 'INTEREST', name: '기획/아이디어' },
  { id: 3, type: 'INTEREST', name: 'AI/데이터' },
];

let mockInterests: { selectedTagIds: number[] } | undefined;
const mockSave = jest.fn();

const mockEnabled = { recommended: true, interests: true };
const mockToggleScrap = jest.fn();
let mockOnScrapFail: (scrapped: boolean) => void = () => {};

const mockRecommended = {
  data: undefined as { pages: { contests: Contest[]; scrappedIds: string[] }[] } | undefined,
  isError: false,
  refetch: jest.fn(),
};

jest.mock('@/api', () => ({
  useClosingSoonPreview: () => ({ data: { contests: [] }, isError: false, refetch: jest.fn() }),
  useRecommendedCompetitions: (options: { enabled: boolean }) => {
    mockEnabled.recommended = options.enabled;
    return mockRecommended;
  },
  useToggleRecommendedScrap: (onFail: (scrapped: boolean) => void) => {
    mockOnScrapFail = onFail;
    return mockToggleScrap;
  },
}));
jest.mock('@/api/profile', () => ({
  useMyProfile: () => ({ data: undefined, refetch: jest.fn() }),
  useMyInterests: (queryOptions: { enabled: boolean }) => {
    mockEnabled.interests = queryOptions.enabled;
    return {
      data: mockInterests && { maxCount: 3, options, ...mockInterests },
      refetch: jest.fn(),
    };
  },
  useUpdateMyInterests: () => ({ mutate: mockSave, isPending: false }),
}));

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

const renderRoute = () =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <HomeRoute />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockLocked = false;
});

describe('HomeRoute before student verification', () => {
  it('hides the recommendations, and asks for verification from the bell and more buttons', async () => {
    mockLocked = true;
    mockInterests = { selectedTagIds: [] };
    mockRecommended.data = { pages: [{ contests: [contestOf(1)], scrappedIds: [] }] };
    const { getByRole, queryByText } = await renderRoute();

    expect(mockEnabled).toEqual({ recommended: false, interests: false });
    expect(queryByText('추천 공모전 1')).toBeNull();
    expect(queryByText('관심 분야만 골라두면')).toBeNull();
    await fireEvent.press(getByRole('button', { name: '알림, 학생 인증 필요' }));
    await fireEvent.press(getByRole('button', { name: '추천 공모전 더보기, 학생 인증 필요' }));

    expect(mockShowVerifyRequired).toHaveBeenCalledTimes(2);
    expect(router.push).not.toHaveBeenCalled();
    mockRecommended.data = undefined;
  });
});

describe('HomeRoute interest banner', () => {
  it('hides the banner until the interests arrive, and when some are already picked', async () => {
    mockInterests = undefined;
    const first = await renderRoute();
    expect(first.queryByText('관심 분야만 골라두면')).toBeNull();
    await first.unmount();

    mockInterests = { selectedTagIds: [3] };
    const second = await renderRoute();
    expect(second.queryByText('관심 분야만 골라두면')).toBeNull();
  });

  it('saves the picked options, and tells when saving failed', async () => {
    mockInterests = { selectedTagIds: [] };
    const { getByText, findByText } = await renderRoute();

    await fireEvent.press(getByText('분야 선택'));
    await fireEvent.press(getByText('AI/데이터'));
    await fireEvent.press(getByText('1개 분야로 추천받기'));

    expect(mockSave).toHaveBeenCalledWith([3], expect.anything());
    await act(async () => mockSave.mock.calls[0][1].onError(new Error('network')));
    expect(await findByText('관심 분야를 저장하지 못했어요.')).toBeTruthy();
  });
});

describe('HomeRoute recommendations', () => {
  it('shows the first three recommendations across the received pages', async () => {
    mockInterests = { selectedTagIds: [3] };
    const contests = [1, 2, 3, 4].map(contestOf);
    mockRecommended.data = {
      pages: [
        { contests: contests.slice(0, 2), scrappedIds: [] },
        { contests: contests.slice(2), scrappedIds: [] },
      ],
    };
    const { getByText, queryByText } = await renderRoute();

    expect(getByText(contests[0].title)).toBeTruthy();
    expect(getByText(contests[2].title)).toBeTruthy();
    expect(queryByText(contests[3].title)).toBeNull();
    mockRecommended.data = undefined;
  });
});

describe('HomeRoute recommendation bookmarks', () => {
  it('sends the next scrap state of the pressed card, and tells when it failed', async () => {
    mockInterests = { selectedTagIds: [3] };
    const contests = [1, 2].map(contestOf);
    mockRecommended.data = { pages: [{ contests, scrappedIds: ['2'] }] };
    const { getAllByRole, findByText } = await renderRoute();

    await fireEvent.press(getAllByRole('button', { name: '스크랩' })[0]);
    expect(mockToggleScrap).toHaveBeenCalledWith('1', true);
    await fireEvent.press(getAllByRole('button', { name: '스크랩 해제' })[0]);
    expect(mockToggleScrap).toHaveBeenLastCalledWith('2', false);

    await act(async () => mockOnScrapFail(false));
    expect(await findByText('스크랩을 해제하지 못했어요.')).toBeTruthy();
    mockRecommended.data = undefined;
  });
});
