import { act, render } from '@testing-library/react-native';

import TeamInviteRoute from '../team-invite';

const mockCalls: string[] = [];
let mockCanGoBack = true;
let mockParams: { teamId: string; token: string } = { teamId: '7', token: 'a' };
jest.mock('expo-router', () => ({
  router: {
    canGoBack: () => mockCanGoBack,
    canDismiss: () => mockCanGoBack,
    back: () => mockCalls.push('back'),
    dismissAll: () => mockCalls.push('dismissAll'),
    dismissTo: (href: string) => mockCalls.push(`dismissTo ${href}`),
    replace: (href: string) => mockCalls.push(`replace ${href}`),
    push: (href: string) => mockCalls.push(`push ${href}`),
  },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => mockParams,
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
// 맨 위에 등록된 로그인 만료 처리 (client.ts처럼 마지막 것만 불러요)
let mockAuthExpired: (() => void) | undefined;
jest.mock('@/api/client', () => ({
  addAuthExpiredHandler: (handler: () => void) => {
    mockAuthExpired = handler;
    return () => undefined;
  },
}));
jest.mock('@/api/profile', () => ({
  getMyProfile: jest.fn(),
  profileKeys: { me: () => ['profile', 'me'] },
}));
// 프로필 확인을 끝내는 함수. 바로 끝내지 않는 테스트에서 직접 불러요
let mockFinishProfile: (() => void) | undefined;
let mockHoldProfile = false;
jest.mock('@/api/queryClient', () => ({
  clearQueryCache: jest.fn(),
  queryClient: {
    fetchQuery: () =>
      new Promise((resolve) => {
        mockFinishProfile = () => resolve({ profile: { nickname: '나' } });
        if (!mockHoldProfile) mockFinishProfile();
      }),
  },
}));
jest.mock('@/screens/search/recentSearches', () => ({
  clearRecentSearches: () => Promise.resolve(),
}));

let mockAuthResult: 'authenticated' | 'unauthenticated' = 'authenticated';
jest.mock('@/auth', () => ({
  getAccessToken: () => Promise.resolve('token'),
  restoreAuthSession: () => Promise.resolve(mockAuthResult),
}));

let mockAcceptSucceeds = true;
jest.mock('@/api/team', () => ({
  useTeamInvitePreview: (teamId: number) => ({
    isPending: false,
    isError: false,
    data: { teamId, teamName: `팀${teamId}`, joinable: true },
    refetch: jest.fn(),
  }),
  useAcceptTeamInvite: () => ({
    isPending: false,
    isError: false,
    reset: () => undefined,
    mutate: (_: unknown, options: { onSuccess: () => void }) => {
      if (mockAcceptSucceeds) options.onSuccess();
    },
  }),
}));

// 로그인 처리는 useSocialLogin 테스트에서 따로 봐요. 여기서는 로그인 성공 뒤만 봐요
let mockLoggedIn: () => void = () => undefined;
jest.mock('@/screens/onboarding', () => ({
  LoginSheet: () => null,
  useSocialLogin: (onSuccess: () => void) => {
    mockLoggedIn = onSuccess;
    return { isKakaoLoading: false, isAppleLoading: false, loginWithKakao: jest.fn() };
  },
}));

type ScreenProps = { view: string; onPrimary: () => void; onSecondary?: () => void };
let mockScreen: ScreenProps;
jest.mock('@/screens/team-invite', () => ({
  ...jest.requireActual('@/screens/team-invite/teamInviteModel'),
  TeamInviteScreen: (props: ScreenProps) => {
    mockScreen = props;
    return null;
  },
}));

const flush = () => act(async () => {});

beforeEach(() => {
  mockCalls.length = 0;
  mockCanGoBack = true;
  mockParams = { teamId: '7', token: 'a' };
  mockAuthResult = 'authenticated';
  mockAcceptSucceeds = true;
  mockHoldProfile = false;
});

describe('TeamInviteRoute', () => {
  it('clears the stack when leaving after logging in on this screen', async () => {
    // 로그아웃 상태로 앱이 켜져 있으면 아래에 로그인 화면이 깔려 있어요
    mockAuthResult = 'unauthenticated';
    await render(<TeamInviteRoute />);
    await flush();
    expect(mockScreen.view).toBe('login');

    await act(async () => mockLoggedIn());
    expect(mockScreen.view).toBe('invite');
    await act(async () => mockScreen.onPrimary());
    expect(mockScreen.view).toBe('joined');

    await act(async () => mockScreen.onPrimary());
    await flush();
    expect(mockCalls).toEqual(['dismissAll', 'replace /team']);
  });

  it('goes back to the app screen underneath when already logged in', async () => {
    await render(<TeamInviteRoute />);
    await flush();
    await act(async () => mockScreen.onPrimary());

    await act(async () => mockScreen.onPrimary());
    await flush();
    expect(mockCalls).toEqual(['dismissTo /team']);
  });

  it('just goes back when leaving without logging in', async () => {
    mockAuthResult = 'unauthenticated';
    await render(<TeamInviteRoute />);
    await flush();

    await act(async () => mockScreen.onSecondary?.());
    expect(mockCalls).toEqual(['back']);
  });

  it('starts fresh when another invite link opens on top', async () => {
    const view = await render(<TeamInviteRoute />);
    await flush();
    await act(async () => mockScreen.onPrimary());
    expect(mockScreen.view).toBe('joined');

    mockParams = { teamId: '8', token: 'b' };
    await view.rerender(<TeamInviteRoute />);
    await flush();
    expect(mockScreen.view).toBe('invite');
  });

  it('does not move after the screen closes while checking the profile', async () => {
    mockHoldProfile = true;
    const view = await render(<TeamInviteRoute />);
    await flush();
    await act(async () => mockScreen.onPrimary());
    await act(async () => mockScreen.onPrimary());

    await view.unmount();
    await act(async () => mockFinishProfile?.());
    expect(mockCalls).toEqual([]);
  });

  it('stays on the login view when the session expires while checking the profile', async () => {
    mockHoldProfile = true;
    await render(<TeamInviteRoute />);
    await flush();
    await act(async () => mockScreen.onPrimary());
    await act(async () => mockScreen.onPrimary());

    await act(async () => mockAuthExpired?.());
    await act(async () => mockFinishProfile?.());
    expect(mockCalls).toEqual([]);
    expect(mockScreen.view).toBe('login');
  });
});
