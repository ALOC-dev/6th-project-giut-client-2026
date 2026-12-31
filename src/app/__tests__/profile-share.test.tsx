import { act, render } from '@testing-library/react-native';
import { AxiosError, type AxiosResponse } from 'axios';

import type { SharedProfileState } from '@/screens/shared-profile';

import ProfileShareRoute from '../profile-share';

const mockRouter = {
  canGoBack: jest.fn(() => true),
  back: jest.fn(),
  dismissTo: jest.fn(),
  replace: jest.fn(),
  push: jest.fn(),
};
let mockToken: string | undefined;
let mockFocused = true;
jest.mock('expo-router', () => ({
  get router() {
    return mockRouter;
  },
  useLocalSearchParams: () => ({ token: mockToken }),
  useNavigation: () => ({ isFocused: () => mockFocused }),
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));

const mockVerified = jest.fn();
jest.mock('@/api', () => ({ getUniversityVerified: () => mockVerified() }));

type Query = { data?: unknown; error?: unknown; isError: boolean };
let mockQuery: Query;
const mockRefetch = jest.fn();
const mockGetTarget = jest.fn();
jest.mock('@/api/profile', () => ({
  getMyProfile: jest.fn(),
  profileKeys: { me: () => ['profile', 'me'] },
  useSharedProfile: () => ({ ...mockQuery, refetch: mockRefetch }),
  useSharedProfileTarget: () => ({ mutateAsync: mockGetTarget }),
}));
const mockFetchMe = jest.fn();
jest.mock('@/api/queryClient', () => ({ queryClient: { fetchQuery: () => mockFetchMe() } }));
const mockShowToast = jest.fn();
jest.mock('@/components/ui', () => ({ useToast: () => ({ show: mockShowToast, props: {} }) }));

type ScreenProps = { state: SharedProfileState; onPressProfile: () => void; onClose: () => void };
let mockScreen: ScreenProps;
jest.mock('@/screens/shared-profile', () => ({
  ...jest.requireActual('@/screens/shared-profile/sharedProfile'),
  SharedProfileScreen: (props: ScreenProps) => {
    mockScreen = props;
    return null;
  },
}));

const httpError = (status: number) =>
  new AxiosError('fail', undefined, undefined, undefined, { status } as AxiosResponse);
const pressProfile = () => act(async () => mockScreen.onPressProfile());

beforeEach(() => {
  jest.clearAllMocks();
  mockRouter.canGoBack.mockReturnValue(true);
  mockToken = 'abc';
  mockFocused = true;
  mockQuery = { data: { nickname: '김민재' }, isError: false };
  mockGetTarget.mockResolvedValue({ userId: 7 });
  mockFetchMe.mockResolvedValue({ profile: { userId: 1 } });
});

describe('ProfileShareRoute 화면 상태', () => {
  it('조회 결과에 맞는 모습을 보여줘요', async () => {
    const view = await render(<ProfileShareRoute />);
    expect(mockScreen.state.status).toBe('ready');

    mockQuery = { isError: false };
    await view.rerender(<ProfileShareRoute />);
    expect(mockScreen.state.status).toBe('loading');

    mockQuery = { isError: true, error: httpError(500) };
    await view.rerender(<ProfileShareRoute />);
    expect(mockScreen.state.status).toBe('error');
  });

  it('토큰이 없거나, 카드를 보는 중에 링크가 만료되면 볼 수 없다고 해요', async () => {
    mockQuery = { data: { nickname: '김민재' }, isError: true, error: httpError(404) };
    const view = await render(<ProfileShareRoute />);
    expect(mockScreen.state.status).toBe('gone');

    mockToken = undefined;
    mockQuery = { isError: false };
    await view.rerender(<ProfileShareRoute />);
    expect(mockScreen.state.status).toBe('gone');
  });

  it('링크로 앱을 처음 열었으면 닫을 때 홈으로 가요', async () => {
    mockRouter.canGoBack.mockReturnValue(false);
    await render(<ProfileShareRoute />);
    mockScreen.onClose();
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });
});

describe('ProfileShareRoute 전체 프로필 보기', () => {
  it('상세 프로필로 이동해요', async () => {
    await render(<ProfileShareRoute />);
    await pressProfile();
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/profile/[userId]',
      params: { userId: '7' },
    });
  });

  it('내 링크면 마이페이지로 이동해요', async () => {
    mockFetchMe.mockResolvedValue({ profile: { userId: 7 } });
    await render(<ProfileShareRoute />);
    await pressProfile();
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/my');
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('학교 인증을 안 했으면 인증 화면으로, 했으면 안내만 해요', async () => {
    mockGetTarget.mockRejectedValue(httpError(403));
    mockVerified.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    await render(<ProfileShareRoute />);

    await pressProfile();
    expect(mockRouter.push).toHaveBeenCalledWith('/student-verify');

    await pressProfile();
    expect(mockRouter.push).toHaveBeenCalledTimes(1);
    expect(mockShowToast).toHaveBeenCalledWith('볼 수 없는 프로필이에요');
  });

  it('볼 수 없는 프로필이면 안내하고 카드를 다시 확인해요', async () => {
    mockGetTarget.mockRejectedValue(httpError(404));
    await render(<ProfileShareRoute />);
    await pressProfile();
    expect(mockShowToast).toHaveBeenCalledWith('볼 수 없는 프로필이에요');
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it('기다리는 사이 화면을 떠났으면 이동하지 않아요', async () => {
    await render(<ProfileShareRoute />);
    mockFocused = false;
    await pressProfile();
    expect(mockRouter.push).not.toHaveBeenCalled();
  });
});
