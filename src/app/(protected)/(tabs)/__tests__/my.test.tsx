import { act, fireEvent, render } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import MyPageRoute from '../my';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
let mockLocked = false;
jest.mock('@/verification', () => ({
  VerifiedTab: ({ header, children }: { header: ReactNode; children: ReactNode }) =>
    mockLocked ? header : children,
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const summary = {
  portfolioCount: 0,
  showcaseCount: 0,
  myTeamCount: 0,
  scrapCount: 3,
  competitionScrapCount: 2,
  teamScrapCount: 1,
  receivedProposalCount: 0,
  receivedRecommendationCount: 0,
  collaborationCount: 0,
};

const ready = <T,>(data: T) => ({ data, isError: false, refetch: jest.fn() });

const infinite = (pages: unknown[] | undefined, overrides: Record<string, unknown> = {}) => ({
  data: pages ? { pages, pageParams: pages.map((_, index) => index) } : undefined,
  isError: false,
  hasNextPage: true,
  isFetchingNextPage: false,
  isFetchNextPageError: false,
  refetch: jest.fn(),
  fetchNextPage: jest.fn(),
  ...overrides,
});

const contest = {
  id: '31',
  org: '서울특별시',
  title: '데이터 공모전',
  deadline: '2099-01-01',
  category: 'AI_DATA',
  activityType: 'COMPETITION',
  status: 'OPEN',
  teamCount: 0,
  views: 0,
  scraps: 0,
  activityFrom: null,
  activityTo: null,
};

const teamSummary = {
  teamId: 7,
  competitionId: 31,
  leaderUserId: 1,
  name: '기웃팀',
  activityMode: 'ONLINE',
  maxMemberCount: 4,
  currentMemberCount: 2,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00Z',
  scrapped: true,
  competitionTitle: '데이터 공모전',
};

const mockPostScraps = infinite([
  { contests: [contest], scrappedIds: ['31'], page: 0, hasNext: true },
]);
const mockTeamScraps = infinite([{ teams: [teamSummary], page: 0, size: 20, hasNext: true }]);
const mockUseMyTeamScraps = jest.fn((_options: { enabled: boolean }) => mockTeamScraps);

jest.mock('@/api', () => ({ useMyCompetitionScraps: () => mockPostScraps }));
jest.mock('@/api/team', () => ({
  useMyTeamScraps: (options: { enabled: boolean }) => mockUseMyTeamScraps(options),
}));
let mockProfile: unknown = null;
jest.mock('@/api/profile', () => ({
  useMyProfile: () =>
    ready({ profileCompleted: false, universityVerified: false, profile: mockProfile, summary }),
}));
const mockShareProfile = jest.fn();
jest.mock('@/hooks/useShareProfile', () => ({
  useShareProfile: () => mockShareProfile,
  getShareProfileErrorMessage: () => '공유 링크를 만들지 못했어요',
}));
// 북마크를 눌렀을 때 서버에 보내는 부분은 useScrapToggle 테스트에서 확인해요
const mockToggle = jest.fn();
let mockOnScrapFail: (scrap: { kind: 'post' | 'team' }, saved: boolean) => void = () => {};
jest.mock('@/screens/mypage/useScrapToggle', () => ({
  useScrapToggle: (onFail: typeof mockOnScrapFail) => {
    mockOnScrapFail = onFail;
    return mockToggle;
  },
}));
// 마이페이지로 돌아올 때 다시 받는 부분은 useRefreshScrapsOnFocus 테스트에서 확인해요
jest.mock('@/screens/mypage/useRefreshScrapsOnFocus', () => ({
  useRefreshScrapsOnFocus: () => {},
}));
jest.mock('@/api/portfolio', () => ({ useMyPortfolioItems: () => ready([]) }));
jest.mock('@/api/activity-history', () => ({ useMyActivityHistories: () => ready([]) }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const nearBottom = {
  nativeEvent: {
    contentOffset: { x: 0, y: 1200 },
    layoutMeasurement: { width: 390, height: 800 },
    contentSize: { width: 390, height: 2000 },
  },
};

const renderRoute = () =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <MyPageRoute />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockProfile = null;
});

describe('MyPageRoute scraps', () => {
  it('shows scrapped posts first, and loads teams only after opening the team tab', async () => {
    const { getByText, queryByText } = await renderRoute();

    expect(getByText('데이터 공모전')).toBeTruthy();
    expect(queryByText('기웃팀')).toBeNull();
    expect(mockUseMyTeamScraps).toHaveBeenLastCalledWith({ enabled: false });

    await fireEvent.press(getByText('팀 1'));

    expect(mockUseMyTeamScraps).toHaveBeenLastCalledWith({ enabled: true });
    expect(getByText('기웃팀')).toBeTruthy();
  });

  it('loads the next page of the open tab near the bottom', async () => {
    const { getByTestId, getByText } = await renderRoute();

    await fireEvent.scroll(getByTestId('mypage-scroll'), nearBottom);
    expect(mockPostScraps.fetchNextPage).toHaveBeenCalledTimes(1);
    expect(mockTeamScraps.fetchNextPage).not.toHaveBeenCalled();

    await fireEvent.press(getByText('팀 1'));
    await fireEvent.scroll(getByTestId('mypage-scroll'), nearBottom);
    expect(mockTeamScraps.fetchNextPage).toHaveBeenCalledTimes(1);
  });

  it('sends the pressed card to the toggle, and shows a toast when it failed', async () => {
    const { getByRole, findByText } = await renderRoute();

    await fireEvent.press(getByRole('button', { name: '데이터 공모전 스크랩 해제' }));
    expect(mockToggle).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'post', contestId: '31' }),
    );

    await act(async () => mockOnScrapFail({ kind: 'post' }, false));
    expect(await findByText('스크랩을 해제하지 못했어요.')).toBeTruthy();

    await act(async () => mockOnScrapFail({ kind: 'team' }, false));
    expect(await findByText('팀 저장을 해제하지 못했어요.')).toBeTruthy();
  });
});

describe('MyPageRoute share', () => {
  it('shares my profile, and shows a toast when the link was not made', async () => {
    mockProfile = {
      userId: 1,
      nickname: '김기웃',
      departmentName: '컴퓨터과학부',
      grade: 3,
      primaryRoles: [],
      activityStatus: 'LOOKING_FOR_TEAM',
      profileImageUrl: null,
      bio: null,
      searchable: true,
      roles: [],
      tags: [],
      portfolioItems: [],
      activityHistories: [],
    };
    mockShareProfile.mockRejectedValue(new Error('network'));
    const { getByRole, findByText } = await renderRoute();

    await fireEvent.press(getByRole('button', { name: '프로필 공유' }));

    expect(mockShareProfile).toHaveBeenCalledWith('김기웃');
    expect(await findByText('공유 링크를 만들지 못했어요')).toBeTruthy();
  });
});

describe('MyPageRoute menu', () => {
  it('opens the settings screen', async () => {
    const { getByRole } = await renderRoute();

    await fireEvent.press(getByRole('button', { name: '메뉴' }));

    expect(router.push).toHaveBeenCalledWith('/settings');
  });

  it('still opens the settings before verification, without loading my page', async () => {
    mockLocked = true;
    mockUseMyTeamScraps.mockClear();
    const { getByRole } = await renderRoute();
    mockLocked = false;

    await fireEvent.press(getByRole('button', { name: '메뉴' }));

    expect(router.push).toHaveBeenCalledWith('/settings');
    expect(mockUseMyTeamScraps).not.toHaveBeenCalled();
  });
});
