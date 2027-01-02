import { act, render } from '@testing-library/react-native';

import { LEGAL_LINKS } from '@/utils/legalLinks';
import { setPendingLink } from '@/utils/pendingLink';

import OnboardingRoute from '../onboarding';

const mockOpenUrl = jest.fn();
jest.mock('@/utils/link', () => ({ openExternalUrl: (url: string) => mockOpenUrl(url) }));
const mockCalls: string[] = [];
let mockCanDismiss = true;
jest.mock('expo-router', () => ({
  router: {
    canDismiss: () => mockCanDismiss,
    dismissAll: () => mockCalls.push('dismissAll'),
    replace: (href: string | { pathname: string }) =>
      mockCalls.push(`replace ${typeof href === 'string' ? href : href.pathname}`),
  },
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('@/api', () => ({ getUniversityVerified: () => Promise.resolve(true) }));
jest.mock('@/api/queryClient', () => ({ clearQueryCache: jest.fn() }));
jest.mock('@/screens/search/recentSearches', () => ({
  clearRecentSearches: () => Promise.resolve(),
}));
jest.mock('@/auth', () => {
  class MockSignInError extends Error {}
  return {
    AppleSignInError: MockSignInError,
    KakaoSignInError: MockSignInError,
    isAppleSignInAvailable: () => Promise.resolve(false),
    signInWithApple: jest.fn(),
    signInWithKakao: () => Promise.resolve(),
  };
});
// 화면 자체는 따로 테스트해서, 여기서는 로그인 버튼 연결만 봐요
let mockOnKakao: () => Promise<void>;
let mockOnTerms: () => void;
let mockOnPrivacy: () => void;
jest.mock('@/screens/onboarding', () => ({
  OnboardingScreen: ({
    onKakao,
    onTerms,
    onPrivacy,
  }: {
    onKakao: () => Promise<void>;
    onTerms: () => void;
    onPrivacy: () => void;
  }) => {
    mockOnKakao = onKakao;
    mockOnTerms = onTerms;
    mockOnPrivacy = onPrivacy;
    return null;
  },
  // 로그인 처리는 useSocialLogin 테스트에서 따로 봐요. 여기서는 로그인 뒤 이동만 봐요
  useSocialLogin: (onSuccess: () => Promise<void>) => ({
    isKakaoLoading: false,
    isAppleLoading: false,
    loginWithKakao: onSuccess,
    loginWithApple: onSuccess,
  }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

beforeEach(() => {
  mockCalls.length = 0;
  mockCanDismiss = true;
  setPendingLink(null);
});

it('opens the matching document from the login sheet', async () => {
  await render(<OnboardingRoute />);

  await act(async () => mockOnTerms());
  expect(mockOpenUrl).toHaveBeenLastCalledWith(LEGAL_LINKS.terms);
  await act(async () => mockOnPrivacy());
  expect(mockOpenUrl).toHaveBeenLastCalledWith(LEGAL_LINKS.privacy);
});

describe('OnboardingRoute login', () => {
  it('closes the screens stacked on onboarding before going home', async () => {
    await render(<OnboardingRoute />);

    await act(() => mockOnKakao());

    expect(mockCalls).toEqual(['dismissAll', 'replace /']);
  });

  it('just replaces onboarding when nothing is stacked on it', async () => {
    mockCanDismiss = false;
    await render(<OnboardingRoute />);

    await act(() => mockOnKakao());

    expect(mockCalls).toEqual(['replace /']);
  });

  it('continues to the team invite opened before login', async () => {
    setPendingLink({ kind: 'teamInvite', invite: { teamId: 7, token: 'abc' } });
    await render(<OnboardingRoute />);

    await act(() => mockOnKakao());

    expect(mockCalls).toEqual(['dismissAll', 'replace /team-invite']);
  });

  it('continues to the shared profile opened before login', async () => {
    setPendingLink({ kind: 'profileShare', token: 'abc' });
    await render(<OnboardingRoute />);

    await act(() => mockOnKakao());

    expect(mockCalls).toEqual(['dismissAll', 'replace /profile-share']);
  });
});
