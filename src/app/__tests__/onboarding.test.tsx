import { act, render } from '@testing-library/react-native';

import OnboardingRoute from '../onboarding';

const mockCalls: string[] = [];
let mockCanDismiss = true;
jest.mock('expo-router', () => ({
  router: {
    canDismiss: () => mockCanDismiss,
    dismissAll: () => mockCalls.push('dismissAll'),
    replace: (href: string) => mockCalls.push(`replace ${href}`),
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
jest.mock('@/screens/onboarding', () => ({
  OnboardingScreen: ({ onKakao }: { onKakao: () => Promise<void> }) => {
    mockOnKakao = onKakao;
    return null;
  },
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

beforeEach(() => {
  mockCalls.length = 0;
  mockCanDismiss = true;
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
});
