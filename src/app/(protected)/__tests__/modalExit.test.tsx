import { fireEvent, render } from '@testing-library/react-native';
import type { ComponentType } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import PortfolioModifyRoute from '../portfolio/modify/[id]';
import PortfolioNewRoute from '../portfolio/new';
import ProfileEditRoute from '../profile-edit';

// 쓸어서 닫기를 끈 화면들이 로딩, 오류 때도 닫기 버튼으로 나갈 수 있는지 봐요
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
  useLocalSearchParams: () => ({ id: '7' }),
}));

let mockQuery: { data: undefined; isError: boolean; refetch: jest.Mock };
const mockMutation = { mutateAsync: jest.fn() };
jest.mock('@/api/profile', () => ({
  useMyProfile: () => mockQuery,
  useAllProfileRoles: () => mockQuery,
  useSkillTags: () => mockQuery,
  useUpdateMyProfile: () => mockMutation,
}));
jest.mock('@/api/portfolio', () => ({
  useMyPortfolioItems: () => mockQuery,
  useCreatePortfolioItem: () => mockMutation,
  useUpdatePortfolioItem: () => mockMutation,
  useDeletePortfolioItem: () => mockMutation,
}));
jest.mock('@/api/upload', () => ({ uploadImage: jest.fn() }));
// 입력 화면은 따로 테스트해요
jest.mock('@/screens/profile-edit', () => ({}));
jest.mock('@/screens/profile-edit/roles', () => ({}));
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
});

describe.each<[string, ComponentType]>([
  ['프로필 편집', ProfileEditRoute],
  ['포트폴리오 추가', PortfolioNewRoute],
  ['포트폴리오 수정', PortfolioModifyRoute],
])('%s', (_name, Route) => {
  it('불러오는 중에 닫을 수 있어요', async () => {
    mockQuery = { data: undefined, isError: false, refetch: jest.fn() };
    const { getByRole, getByLabelText } = await renderRoute(Route);

    expect(getByLabelText(/불러오는 중/)).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: '닫기' }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('실패하면 다시 시도하거나 닫을 수 있어요. 돌아갈 화면이 없으면 마이페이지로 가요', async () => {
    mockQuery = { data: undefined, isError: true, refetch: jest.fn() };
    mockCanGoBack = false;
    const { getByRole, getByText } = await renderRoute(Route);

    await fireEvent.press(getByText('다시 시도'));
    expect(mockQuery.refetch).toHaveBeenCalled();
    await fireEvent.press(getByRole('button', { name: '닫기' }));
    expect(mockBack).not.toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/my');
  });
});
