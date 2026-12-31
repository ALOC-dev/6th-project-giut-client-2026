import { login } from '@react-native-seoul/kakao-login';
import { AxiosError, AxiosHeaders, create } from 'axios';
import { isAvailableAsync, signInAsync } from 'expo-apple-authentication';
import { digestStringAsync } from 'expo-crypto';
import { Platform } from 'react-native';

import {
  parseAuthTokens,
  requestTokenRefreshOnce,
  isAppleSignInAvailable,
  restoreAuthSession,
  signInWithApple,
  signInWithKakao,
} from '../authApi';
import {
  clearPendingAppleName,
  getPendingAppleName,
  savePendingAppleName,
} from '../applePendingName';
import {
  AuthSessionChangedError,
  clearAuthTokens,
  getAccessToken,
  getAuthSessionVersion,
  getRefreshToken,
  saveRefreshedTokens,
  saveAuthTokens,
} from '../tokenStorage';

jest.mock('@react-native-seoul/kakao-login', () => ({ login: jest.fn() }));
jest.mock('expo-apple-authentication', () => ({
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
  isAvailableAsync: jest.fn(),
  signInAsync: jest.fn(),
}));
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: jest.fn(),
  randomUUID: jest.fn(() => 'raw-nonce'),
}));
jest.mock('axios', () => {
  const actualAxios = jest.requireActual('axios');
  return {
    ...actualAxios,
    create: jest.fn(() => ({ post: jest.fn() })),
  };
});
jest.mock('../applePendingName', () => ({
  clearPendingAppleName: jest.fn(),
  getPendingAppleName: jest.fn(),
  savePendingAppleName: jest.fn(),
}));
jest.mock('../tokenStorage', () => ({
  AuthSessionChangedError: class AuthSessionChangedError extends Error {},
  clearAuthTokens: jest.fn(),
  getAccessToken: jest.fn(),
  getAuthSessionVersion: jest.fn(),
  getRefreshToken: jest.fn(),
  saveRefreshedTokens: jest.fn(),
  saveAuthTokens: jest.fn(),
}));

const authPost = jest.mocked(create).mock.results[0]?.value.post as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(getAuthSessionVersion).mockReturnValue(5);
});

describe('auth token response parsing', () => {
  it('parses a direct login response', () => {
    expect(
      parseAuthTokens({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      }),
    ).toEqual({ accessToken: 'access-token', refreshToken: 'refresh-token' });
  });

  it('parses tokens from an API response envelope', () => {
    expect(
      parseAuthTokens({
        data: { accessToken: 'access-token', refreshToken: 'refresh-token' },
      }),
    ).toEqual({ accessToken: 'access-token', refreshToken: 'refresh-token' });
  });

  it('rejects an invalid login response', () => {
    expect(() => parseAuthTokens({ accessToken: 'access-token' })).toThrow(
      '인증 서버 응답에 토큰이 없습니다.',
    );
  });
});

const httpError = (status?: number) =>
  new AxiosError(
    'Request failed',
    status ? String(status) : 'ERR_NETWORK',
    undefined,
    undefined,
    status
      ? {
          status,
          statusText: '',
          headers: {},
          config: { headers: new AxiosHeaders() },
          data: {},
        }
      : undefined,
  );

describe('Kakao sign-in errors', () => {
  it('classifies a cancelled Kakao SDK login', async () => {
    jest.mocked(login).mockRejectedValue(new Error('ClientFailed(Cancelled)'));

    await expect(signInWithKakao()).rejects.toMatchObject({ kind: 'cancelled' });
    expect(authPost).not.toHaveBeenCalled();
  });

  it('classifies another Kakao SDK failure', async () => {
    jest.mocked(login).mockRejectedValue(new Error('MustInitAppKey'));

    await expect(signInWithKakao()).rejects.toMatchObject({ kind: 'sdk' });
    expect(authPost).not.toHaveBeenCalled();
  });

  it('classifies a Giut server failure after Kakao login', async () => {
    jest.mocked(login).mockResolvedValue({ accessToken: 'kakao-access-token' } as never);
    authPost.mockRejectedValue(new Error('Network Error'));

    await expect(signInWithKakao()).rejects.toMatchObject({ kind: 'server' });
    expect(saveAuthTokens).not.toHaveBeenCalled();
  });

  it.each([
    [401, 'unauthorized'],
    [409, 'conflict'],
    [500, 'server'],
    [undefined, 'network'],
  ])('classifies a Giut server %s response after Kakao login as %s', async (status, kind) => {
    jest.mocked(login).mockResolvedValue({ accessToken: 'kakao-access-token' } as never);
    authPost.mockRejectedValue(httpError(status));

    await expect(signInWithKakao()).rejects.toMatchObject({ kind });
    expect(saveAuthTokens).not.toHaveBeenCalled();
  });

  it('classifies an invalid Giut server response', async () => {
    jest.mocked(login).mockResolvedValue({ accessToken: 'kakao-access-token' } as never);
    authPost.mockResolvedValue({ data: { accessToken: 'access-token' } });

    await expect(signInWithKakao()).rejects.toMatchObject({ kind: 'response' });
    expect(saveAuthTokens).not.toHaveBeenCalled();
  });

  it('classifies a secure token storage failure', async () => {
    jest.mocked(login).mockResolvedValue({ accessToken: 'kakao-access-token' } as never);
    authPost.mockResolvedValue({
      data: { accessToken: 'access-token', refreshToken: 'refresh-token' },
    });
    jest.mocked(saveAuthTokens).mockRejectedValue(new Error('SecureStore failed'));

    await expect(signInWithKakao()).rejects.toMatchObject({ kind: 'storage' });
  });
});

const appleCredential = {
  user: 'apple-user',
  state: null,
  identityToken: 'apple-identity-token',
  authorizationCode: 'apple-authorization-code',
  fullName: { givenName: '길동', familyName: '홍' },
  email: 'user@privaterelay.appleid.com',
  realUserStatus: 1,
};

describe('Apple sign-in', () => {
  beforeEach(() => {
    jest.mocked(digestStringAsync).mockResolvedValue('hashed-nonce');
    jest.mocked(saveAuthTokens).mockResolvedValue(undefined);
    jest.mocked(getPendingAppleName).mockResolvedValue(null);
  });

  it('sends the hashed nonce to Apple and the raw nonce to the Giut server', async () => {
    jest.mocked(signInAsync).mockResolvedValue(appleCredential as never);
    authPost.mockResolvedValue({
      data: { accessToken: 'access-token', refreshToken: 'refresh-token' },
    });

    await expect(signInWithApple()).resolves.toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    expect(digestStringAsync).toHaveBeenCalledWith('SHA-256', 'raw-nonce');
    expect(signInAsync).toHaveBeenCalledWith({ requestedScopes: [0, 1], nonce: 'hashed-nonce' });
    expect(authPost).toHaveBeenCalledWith('/api/oauth/apple/mobile', {
      identityToken: 'apple-identity-token',
      authorizationCode: 'apple-authorization-code',
      nonce: 'raw-nonce',
      givenName: '길동',
      familyName: '홍',
    });
    expect(savePendingAppleName).toHaveBeenCalledWith('apple-user', {
      givenName: '길동',
      familyName: '홍',
    });
    expect(clearPendingAppleName).toHaveBeenCalled();
    expect(saveAuthTokens).toHaveBeenCalledWith({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
  });

  it('lowercases the hashed nonce sent to Apple', async () => {
    jest.mocked(digestStringAsync).mockResolvedValue('ABCDEF');
    jest.mocked(signInAsync).mockRejectedValue(new Error('stop'));

    await expect(signInWithApple()).rejects.toMatchObject({ kind: 'sdk' });
    expect(signInAsync).toHaveBeenCalledWith(expect.objectContaining({ nonce: 'abcdef' }));
  });

  it('resends the stored name when Apple omits it after a failed first attempt', async () => {
    jest.mocked(signInAsync).mockResolvedValue({ ...appleCredential, fullName: null } as never);
    jest.mocked(getPendingAppleName).mockResolvedValue({ givenName: '길동', familyName: '홍' });
    authPost.mockResolvedValue({
      data: { accessToken: 'access-token', refreshToken: 'refresh-token' },
    });

    await signInWithApple();

    expect(getPendingAppleName).toHaveBeenCalledWith('apple-user');
    expect(authPost).toHaveBeenCalledWith(
      '/api/oauth/apple/mobile',
      expect.objectContaining({ givenName: '길동', familyName: '홍' }),
    );
  });

  it('sends null names when Apple omits them and none are stored', async () => {
    jest.mocked(signInAsync).mockResolvedValue({ ...appleCredential, fullName: null } as never);
    authPost.mockResolvedValue({
      data: { accessToken: 'access-token', refreshToken: 'refresh-token' },
    });

    await signInWithApple();

    expect(authPost).toHaveBeenCalledWith(
      '/api/oauth/apple/mobile',
      expect.objectContaining({ givenName: null, familyName: null }),
    );
  });

  it('keeps the stored name when the Giut server rejects the login', async () => {
    jest.mocked(signInAsync).mockResolvedValue(appleCredential as never);
    authPost.mockRejectedValue(httpError(502));

    await expect(signInWithApple()).rejects.toMatchObject({ kind: 'server' });
    expect(savePendingAppleName).toHaveBeenCalled();
    expect(clearPendingAppleName).not.toHaveBeenCalled();
  });

  it.each([
    [401, 'unauthorized'],
    [409, 'conflict'],
    [400, 'server'],
    [undefined, 'network'],
  ])('classifies a Giut server %s response as %s', async (status, kind) => {
    jest.mocked(signInAsync).mockResolvedValue(appleCredential as never);
    authPost.mockRejectedValue(httpError(status));

    await expect(signInWithApple()).rejects.toMatchObject({ kind });
    expect(saveAuthTokens).not.toHaveBeenCalled();
  });

  it('classifies a cancelled Apple login', async () => {
    jest
      .mocked(signInAsync)
      .mockRejectedValue(Object.assign(new Error('canceled'), { code: 'ERR_REQUEST_CANCELED' }));

    await expect(signInWithApple()).rejects.toMatchObject({ kind: 'cancelled' });
    expect(authPost).not.toHaveBeenCalled();
  });

  it('classifies another Apple login failure', async () => {
    jest.mocked(signInAsync).mockRejectedValue(new Error('ERR_REQUEST_FAILED'));

    await expect(signInWithApple()).rejects.toMatchObject({ kind: 'sdk' });
    expect(authPost).not.toHaveBeenCalled();
  });

  it('rejects an Apple credential without an identity token', async () => {
    jest
      .mocked(signInAsync)
      .mockResolvedValue({ ...appleCredential, identityToken: null } as never);

    await expect(signInWithApple()).rejects.toMatchObject({ kind: 'sdk' });
    expect(authPost).not.toHaveBeenCalled();
  });

  it('is unavailable outside iOS', async () => {
    const originalOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });

    try {
      await expect(isAppleSignInAvailable()).resolves.toBe(false);
      expect(isAvailableAsync).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    }
  });

  it('checks the device on iOS', async () => {
    const originalOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    jest.mocked(isAvailableAsync).mockResolvedValue(true);

    try {
      await expect(isAppleSignInAvailable()).resolves.toBe(true);
    } finally {
      Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    }
  });
});

describe('auth session restoration', () => {
  it('keeps the session when an access token is stored', async () => {
    jest.mocked(getAccessToken).mockResolvedValue('stored-access-token');

    await expect(restoreAuthSession()).resolves.toBe('authenticated');
    expect(getRefreshToken).not.toHaveBeenCalled();
    expect(authPost).not.toHaveBeenCalled();
  });

  it('returns an unauthenticated state when no tokens are stored', async () => {
    jest.mocked(getAccessToken).mockResolvedValue(null);
    jest.mocked(getRefreshToken).mockResolvedValue(null);

    await expect(restoreAuthSession()).resolves.toBe('unauthenticated');
    expect(authPost).not.toHaveBeenCalled();
  });

  it('restores the session with a refresh token', async () => {
    jest.mocked(getAccessToken).mockResolvedValue(null);
    jest.mocked(getRefreshToken).mockResolvedValue('stored-refresh-token');
    authPost.mockResolvedValue({
      data: { accessToken: 'refreshed-access-token', refreshToken: 'refreshed-refresh-token' },
    });

    await expect(restoreAuthSession()).resolves.toBe('authenticated');
    expect(authPost).toHaveBeenCalledWith('/api/auth/refresh', {
      refreshToken: 'stored-refresh-token',
    });
    expect(saveRefreshedTokens).toHaveBeenCalledWith(
      { accessToken: 'refreshed-access-token', refreshToken: 'refreshed-refresh-token' },
      5,
    );
  });

  it('clears stored tokens when refresh authentication is rejected', async () => {
    jest.mocked(getAccessToken).mockResolvedValue(null);
    jest.mocked(getRefreshToken).mockResolvedValue('expired-refresh-token');
    authPost.mockRejectedValue({ isAxiosError: true, response: { status: 401 } });

    await expect(restoreAuthSession()).resolves.toBe('unauthenticated');
    expect(clearAuthTokens).toHaveBeenCalledTimes(1);
  });

  it('keeps a newer session when an old restoration request is rejected', async () => {
    jest
      .mocked(getAccessToken)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce('new-session-access-token');
    jest.mocked(getRefreshToken).mockResolvedValue('expired-refresh-token');
    jest.mocked(getAuthSessionVersion).mockReturnValueOnce(5).mockReturnValueOnce(6);
    authPost.mockRejectedValue({ isAxiosError: true, response: { status: 401 } });

    await expect(restoreAuthSession()).resolves.toBe('authenticated');
    expect(clearAuthTokens).not.toHaveBeenCalled();
  });

  it('reports a network error when refresh fails without a response', async () => {
    jest.mocked(getAccessToken).mockResolvedValue(null);
    jest.mocked(getRefreshToken).mockResolvedValue('stored-refresh-token');
    authPost.mockRejectedValue({ isAxiosError: true, request: {} });

    await expect(restoreAuthSession()).resolves.toBe('network-unavailable');
    expect(clearAuthTokens).not.toHaveBeenCalled();
  });

  it('reports a server error for an invalid refresh response', async () => {
    jest.mocked(getAccessToken).mockResolvedValue(null);
    jest.mocked(getRefreshToken).mockResolvedValue('stored-refresh-token');
    authPost.mockResolvedValue({ data: {} });

    await expect(restoreAuthSession()).resolves.toBe('server-unavailable');
  });

  it('uses the latest session when it changes during restoration', async () => {
    jest
      .mocked(getAccessToken)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce('new-session-access-token');
    jest.mocked(getRefreshToken).mockResolvedValue('old-refresh-token');
    authPost.mockResolvedValue({
      data: { accessToken: 'old-session-access-token', refreshToken: 'old-session-refresh-token' },
    });
    jest.mocked(saveRefreshedTokens).mockRejectedValue(new AuthSessionChangedError());

    await expect(restoreAuthSession()).resolves.toBe('authenticated');
  });

  it('reports a storage error when stored tokens cannot be read', async () => {
    jest.mocked(getAccessToken).mockResolvedValue(null);
    jest.mocked(getRefreshToken).mockRejectedValue(new Error('SecureStore failed'));

    await expect(restoreAuthSession()).resolves.toBe('storage-unavailable');
  });

  it('keeps the stored token when saving refreshed tokens fails', async () => {
    jest.mocked(getAccessToken).mockResolvedValue(null);
    jest.mocked(getRefreshToken).mockResolvedValue('stored-refresh-token');
    authPost.mockResolvedValue({
      data: { accessToken: 'refreshed-access-token', refreshToken: 'refreshed-refresh-token' },
    });
    jest.mocked(saveRefreshedTokens).mockRejectedValueOnce(new Error('SecureStore failed'));

    await expect(restoreAuthSession()).resolves.toBe('storage-unavailable');
    expect(clearAuthTokens).not.toHaveBeenCalled();
  });

  it('shares one refresh request between concurrent callers', async () => {
    let resolveRefresh!: (value: { data: { accessToken: string; refreshToken: string } }) => void;
    authPost.mockReturnValue(new Promise((resolve) => (resolveRefresh = resolve)));

    const first = requestTokenRefreshOnce('stored-refresh-token');
    const second = requestTokenRefreshOnce('stored-refresh-token');
    resolveRefresh({
      data: { accessToken: 'refreshed-access-token', refreshToken: 'refreshed-refresh-token' },
    });

    await expect(Promise.all([first, second])).resolves.toEqual([
      { accessToken: 'refreshed-access-token', refreshToken: 'refreshed-refresh-token' },
      { accessToken: 'refreshed-access-token', refreshToken: 'refreshed-refresh-token' },
    ]);
    expect(authPost).toHaveBeenCalledTimes(1);
  });
});
