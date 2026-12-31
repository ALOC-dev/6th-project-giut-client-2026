import { act, render } from '@testing-library/react-native';
import { AxiosError, type AxiosResponse } from 'axios';

import type { SharedProfileState } from '@/screens/shared-profile';

import { getPendingLink, setPendingLink } from '@/utils/pendingLink';

import ProfileShareRoute from '../profile-share';

const mockRouter = {
  canGoBack: jest.fn(() => true),
  canDismiss: jest.fn(() => true),
  dismissAll: jest.fn(),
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
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

let mockAuthResult: string;
let mockAccessToken: string | null;
jest.mock('@/auth', () => ({
  getAccessToken: () => Promise.resolve(mockAccessToken),
  restoreAuthSession: () => Promise.resolve(mockAuthResult),
}));
let mockAuthExpired: () => void;
jest.mock('@/api/client', () => ({
  addAuthExpiredHandler: (handler: () => void) => {
    mockAuthExpired = handler;
    return () => undefined;
  },
}));
// 로그인 처리는 useSocialLogin 테스트에서 따로 봐요. 여기서는 로그인 성공 뒤만 봐요
let mockLoggedIn: () => void;
jest.mock('@/screens/onboarding', () => ({
  LoginSheet: () => null,
  useSocialLogin: (onSuccess: () => void) => {
    mockLoggedIn = onSuccess;
    return { isKakaoLoading: false, isAppleLoading: false, loginWithKakao: jest.fn() };
  },
}));
jest.mock('@/screens/search/recentSearches', () => ({
  clearRecentSearches: () => Promise.resolve(),
}));

const mockVerified = jest.fn();
jest.mock('@/api', () => ({ getUniversityVerified: () => mockVerified() }));

type Query = { data?: unknown; error?: unknown; isError: boolean };
let mockQuery: Query;
let mockEnabled: boolean;
const mockRefetch = jest.fn();
const mockGetTarget = jest.fn();
jest.mock('@/api/profile', () => ({
  getMyProfile: jest.fn(),
  profileKeys: { me: () => ['profile', 'me'] },
  useSharedProfile: (_token: string, options: { enabled: boolean }) => {
    mockEnabled = options.enabled;
    return { ...mockQuery, refetch: mockRefetch };
  },
  useSharedProfileTarget: () => ({ mutateAsync: mockGetTarget }),
}));
const mockFetchMe = jest.fn();
jest.mock('@/api/queryClient', () => ({
  clearQueryCache: jest.fn(),
  queryClient: { fetchQuery: () => mockFetchMe() },
}));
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
  setPendingLink(null);
  mockAuthResult = 'authenticated';
  mockAccessToken = 'token';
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
    // 인증을 마치면 돌아올 카드를 기억해요
    expect(getPendingLink()).toEqual({ kind: 'profileShare', token: 'abc' });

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

describe('ProfileShareRoute 로그인', () => {
  it('로그인하지 않았으면 카드를 부르지 않고 안내하고, 로그인하면 카드를 보여줘요', async () => {
    mockAuthResult = 'unauthenticated';
    await render(<ProfileShareRoute />);
    expect(mockScreen.state.status).toBe('login');
    expect(mockEnabled).toBe(false);

    await act(async () => mockLoggedIn());
    expect(mockScreen.state.status).toBe('ready');
    expect(mockEnabled).toBe(true);

    // 아래에 깔린 로그인 화면으로 돌아가지 않아요
    await act(async () => mockScreen.onClose());
    expect(mockRouter.back).not.toHaveBeenCalled();
    expect(mockRouter.dismissAll).toHaveBeenCalledTimes(1);
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });

  it('로그인하지 않고 닫으면 나중에 이어서 열 수 있게 기억해요', async () => {
    mockAuthResult = 'unauthenticated';
    mockAccessToken = null;
    const view = await render(<ProfileShareRoute />);
    await act(async () => mockScreen.onClose());
    expect(mockRouter.back).toHaveBeenCalledTimes(1);

    await view.unmount();
    await act(async () => {});
    expect(getPendingLink()).toEqual({ kind: 'profileShare', token: 'abc' });
  });

  it('로그인한 채 닫으면 기억하지 않아요', async () => {
    const view = await render(<ProfileShareRoute />);
    await view.unmount();
    await act(async () => {});
    expect(getPendingLink()).toBeNull();
  });

  it('보는 중에 로그인이 만료되면 로그인 안내로 바뀌어요', async () => {
    await render(<ProfileShareRoute />);
    await act(async () => mockAuthExpired());
    expect(mockScreen.state.status).toBe('login');
  });

  it('로그인 상태를 확인하지 못했으면 다시 확인할 수 있어요', async () => {
    mockAuthResult = 'network-unavailable';
    await render(<ProfileShareRoute />);
    const { state } = mockScreen;
    if (state.status !== 'error') throw new Error('오류 화면이어야 해요');

    mockAuthResult = 'authenticated';
    await act(async () => state.onRetry());
    expect(mockScreen.state.status).toBe('ready');
  });
});
