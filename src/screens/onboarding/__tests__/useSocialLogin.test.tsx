import { act, renderHook, waitFor } from '@testing-library/react-native';
import { Alert, Platform } from 'react-native';

import {
  AppleSignInError,
  isAppleSignInAvailable,
  KakaoSignInError,
  signInWithApple,
  signInWithKakao,
} from '@/auth';

import { useSocialLogin } from '../useSocialLogin';

jest.mock('@/auth', () => {
  class MockSignInError extends Error {
    kind: string;
    constructor(mockKind: string) {
      super(mockKind);
      this.kind = mockKind;
    }
  }
  return {
    AppleSignInError: class extends MockSignInError {},
    KakaoSignInError: class extends MockSignInError {},
    isAppleSignInAvailable: jest.fn(),
    signInWithApple: jest.fn(),
    signInWithKakao: jest.fn(),
  };
});

const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

beforeEach(() => {
  jest.clearAllMocks();
  Platform.OS = 'ios';
  jest.mocked(isAppleSignInAvailable).mockResolvedValue(true);
});

async function renderLogin() {
  const onSuccess = jest.fn();
  const view = await renderHook(() => useSocialLogin(onSuccess));
  await waitFor(() => expect(view.result.current.loginWithApple).toBeDefined());
  return { ...view, onSuccess };
}

describe('useSocialLogin', () => {
  it.each([
    ['conflict', '이미 다른 방법으로 가입한 이메일이에요', '처음 가입한 방법으로 로그인해 주세요.'],
    ['unauthorized', '카카오 로그인에 실패했어요', '다시 로그인해 주세요.'],
    ['server', '카카오 로그인에 실패했어요', '잠시 후 다시 시도해 주세요.'],
    ['network', '로그인 정보를 확인하지 못했어요', '네트워크 연결을 확인하고 다시 시도해 주세요.'],
    ['sdk', '카카오 로그인을 시작하지 못했어요', '잠시 후 다시 시도해 주세요.'],
  ])('tells why Kakao login failed (%s)', async (kind, title, message) => {
    jest.mocked(signInWithKakao).mockRejectedValue(new KakaoSignInError(kind as never));
    const { result, onSuccess } = await renderLogin();

    await act(() => result.current.loginWithKakao());

    expect(alert).toHaveBeenCalledWith(title, message);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('stays quiet when the Kakao login is cancelled', async () => {
    jest.mocked(signInWithKakao).mockRejectedValue(new KakaoSignInError('cancelled'));
    const { result } = await renderLogin();

    await act(() => result.current.loginWithKakao());

    expect(alert).not.toHaveBeenCalled();
  });

  it('names Apple in the Apple login failure', async () => {
    jest.mocked(signInWithApple).mockRejectedValue(new AppleSignInError('server'));
    const { result } = await renderLogin();

    await act(() => result.current.loginWithApple!());

    expect(alert).toHaveBeenCalledWith('Apple 로그인에 실패했어요', '잠시 후 다시 시도해 주세요.');
  });
});
