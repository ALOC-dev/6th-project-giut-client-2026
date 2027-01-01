import { fireEvent, render } from '@testing-library/react-native';
import type { ComponentType } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ActivityHistoryModifyRoute from '../activity-history/modify/[id]';
import PortfolioEditRoute from '../portfolio/edit';
import PortfolioModifyRoute from '../portfolio/modify/[id]';
import PortfolioNewRoute from '../portfolio/new';
import ProfileCreateRoute from '../profile-create';
import ProfileEditRoute from '../profile-edit';
import UserProfileRoute from '../profile/[userId]';
import TeamCreateRoute from '../team/create';

// 화면들이 로딩, 오류 때도 버튼으로 나갈 수 있는지 봐요
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockCanGoBack = true;
jest.mock('expo-router', () => ({
  router: {
    back: () => mockBack(),
    replace: (href: unknown) => mockReplace(href),
    canGoBack: () => mockCanGoBack,
  },
  useLocalSearchParams: () => mockParams,
  useNavigation: () => ({ isFocused: () => true }),
  Stack: { Screen: () => null },
}));
let mockParams: Record<string, string>;

let mockQuery: {
  data: unknown;
  isFetchedAfterMount?: boolean;
  isError: boolean;
  refetch: jest.Mock;
};
const mockMutation = { mutateAsync: jest.fn() };
jest.mock('@/api/profile', () => ({
  useMyProfile: () => mockQuery,
  usePublicProfile: () => mockQuery,
  useRecommendProfile: () => mockMutation,
  useBlockUser: () => mockMutation,
  useAllProfileRoles: () => mockQuery,
  useSkillTags: () => mockQuery,
  useDepartments: () => mockQuery,
  useUpdateMyProfile: () => mockMutation,
  useCreateMyProfile: () => mockMutation,
}));
jest.mock('@/api/activity-history', () => ({
  useMyActivityHistories: () => mockQuery,
  useUpdateActivityHistory: () => mockMutation,
  useDeleteActivityHistory: () => mockMutation,
}));
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useMutationState: () => [],
}));
jest.mock('@/api/portfolio', () => ({
  portfolioKeys: { create: () => ['portfolio', 'create'] },
  useSavePortfolioShowcase: () => mockMutation,
  useMyPortfolioItems: () => mockQuery,
  useCreatePortfolioItem: () => mockMutation,
  useUpdatePortfolioItem: () => mockMutation,
  useDeletePortfolioItem: () => mockMutation,
}));
jest.mock('@/api/team', () => ({ useCreateTeam: () => mockMutation }));
jest.mock('@/api/upload', () => ({ uploadImage: jest.fn() }));
// 입력 화면은 따로 테스트해요
jest.mock('@/api/chatApi', () => ({ createPersonalChatRoom: jest.fn() }));
jest.mock('@/hooks/useShareProfile', () => ({ useShareProfile: () => jest.fn() }));
jest.mock('@/screens/chat', () => ({}));
jest.mock('@/screens/mypage', () => ({}));
jest.mock('@/screens/user-profile', () => ({ parseUserId: Number }));
jest.mock('@/screens/activity-history-form', () => ({}));
jest.mock('@/screens/profile-create', () => ({}));
jest.mock('@/screens/team-create', () => ({}));
jest.mock('@/screens/profile-edit', () => ({}));
jest.mock('@/screens/profile-edit/roles', () => ({}));
jest.mock('@/screens/portfolio-edit', () => ({}));
jest.mock('@/screens/portfolio-form', () => ({}));
jest.mock('@/screens/portfolio-detail', () => ({}));

const renderRoute = (Route: ComponentType) =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      <Route />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockCanGoBack = true;
  mockParams = { id: '7', contestId: '3', userId: '12' };
});

// 이름, 화면, 나가기 버튼, 돌아갈 화면이 없을 때 갈 곳
describe.each<[string, ComponentType, string, string]>([
  ['프로필 편집', ProfileEditRoute, '닫기', '/my'],
  ['포트폴리오 추가', PortfolioNewRoute, '닫기', '/my'],
  ['포트폴리오 수정', PortfolioModifyRoute, '닫기', '/my'],
  ['프로필 만들기', ProfileCreateRoute, '닫기', '/'],
  ['팀 만들기', TeamCreateRoute, '뒤로 가기', '/'],
  ['활동 이력 수정', ActivityHistoryModifyRoute, '뒤로 가기', '/my'],
  ['포트폴리오 편집', PortfolioEditRoute, '뒤로 가기', '/my'],
  ['다른 사람 프로필', UserProfileRoute, '뒤로 가기', '/'],
])('%s', (_name, Route, button, fallback) => {
  it('불러오는 중에 닫을 수 있어요', async () => {
    mockQuery = { data: undefined, isError: false, refetch: jest.fn() };
    const { getByRole, getByLabelText } = await renderRoute(Route);

    expect(getByLabelText(/(불러오는|준비) 중/)).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: button }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('실패하면 다시 시도하거나 닫을 수 있어요. 돌아갈 화면이 없어도 나가져요', async () => {
    mockQuery = {
      data: undefined,
      isFetchedAfterMount: true,
      isError: true,
      refetch: jest.fn(),
    };
    mockCanGoBack = false;
    const { getByRole, getByText } = await renderRoute(Route);

    await fireEvent.press(getByText('다시 시도'));
    expect(mockQuery.refetch).toHaveBeenCalled();
    await fireEvent.press(getByRole('button', { name: button }));
    expect(mockBack).not.toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith(fallback);
  });
});

it('초대로 합류한 뒤의 프로필 만들기는 내 팀으로 나가요', async () => {
  mockQuery = { data: undefined, isError: true, refetch: jest.fn() };
  mockParams = { next: 'team' };
  const { getByRole } = await renderRoute(ProfileCreateRoute);

  await fireEvent.press(getByRole('button', { name: '닫기' }));
  expect(mockBack).not.toHaveBeenCalled();
  expect(mockReplace).toHaveBeenCalledWith('/team');
});

it('공모전을 찾지 못한 팀 만들기에서도 나갈 수 있어요', async () => {
  mockQuery = { data: undefined, isError: false, refetch: jest.fn() };
  mockParams = {};
  const { getByRole, getByText } = await renderRoute(TeamCreateRoute);

  expect(getByText('팀을 만들 공모전을 찾지 못했어요')).toBeTruthy();
  await fireEvent.press(getByRole('button', { name: '뒤로 가기' }));
  expect(mockBack).toHaveBeenCalledTimes(1);
});

it('이미 삭제된 활동 이력 안내에서도 나갈 수 있어요', async () => {
  mockQuery = { data: [], isFetchedAfterMount: true, isError: false, refetch: jest.fn() };
  const { getByRole, getByText } = await renderRoute(ActivityHistoryModifyRoute);

  expect(getByText('존재하지 않는 활동 이력이에요')).toBeTruthy();
  await fireEvent.press(getByRole('button', { name: '뒤로 가기' }));
  expect(mockBack).toHaveBeenCalledTimes(1);
});
