import { login } from '@react-native-seoul/kakao-login';
import { create } from 'axios';

import {
  parseAccessToken,
  parseAuthTokens,
  requestAccessTokenRefreshOnce,
  restoreAuthSession,
  signInWithKakao,
} from '../authApi';
import {
  clearAuthTokens,
  getAccessToken,
  getAuthSessionVersion,
  getRefreshToken,
  saveAccessToken,
  saveAuthTokens,
} from '../tokenStorage';

jest.mock('@react-native-seoul/kakao-login', () => ({ login: jest.fn() }));
jest.mock('axios', () => {
  const actualAxios = jest.requireActual('axios');
  return {
    ...actualAxios,
    create: jest.fn(() => ({ post: jest.fn() })),
  };
});
jest.mock('../tokenStorage', () => ({
  clearAuthTokens: jest.fn(),
  getAccessToken: jest.fn(),
  getAuthSessionVersion: jest.fn(),
  getRefreshToken: jest.fn(),
  saveAccessToken: jest.fn(),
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

  it('keeps only the new access token from a refresh response', () => {
    expect(parseAccessToken({ data: { accessToken: 'new-access-token' } })).toBe(
      'new-access-token',
    );
  });

  it('rejects an invalid login response', () => {
    expect(() => parseAuthTokens({ accessToken: 'access-token' })).toThrow(
      '인증 서버 응답에 토큰이 없습니다.',
    );
  });
});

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
    authPost.mockResolvedValue({ data: { accessToken: 'refreshed-access-token' } });

    await expect(restoreAuthSession()).resolves.toBe('authenticated');
    expect(authPost).toHaveBeenCalledWith('/api/auth/refresh', {
      refreshToken: 'stored-refresh-token',
    });
    expect(saveAccessToken).toHaveBeenCalledWith('refreshed-access-token', 5);
  });

  it('clears stored tokens when refresh authentication is rejected', async () => {
    jest.mocked(getAccessToken).mockResolvedValue(null);
    jest.mocked(getRefreshToken).mockResolvedValue('expired-refresh-token');
    authPost.mockRejectedValue({ isAxiosError: true, response: { status: 401 } });

    await expect(restoreAuthSession()).resolves.toBe('unauthenticated');
    expect(clearAuthTokens).toHaveBeenCalledTimes(1);
  });

  it('keeps the session pending when refresh fails temporarily', async () => {
    jest.mocked(getAccessToken).mockResolvedValue(null);
    jest.mocked(getRefreshToken).mockResolvedValue('stored-refresh-token');
    authPost.mockRejectedValue(new Error('Network Error'));

    await expect(restoreAuthSession()).resolves.toBe('unavailable');
    expect(clearAuthTokens).not.toHaveBeenCalled();
  });

  it('shares one refresh request between concurrent callers', async () => {
    let resolveRefresh!: (value: { data: { accessToken: string } }) => void;
    authPost.mockReturnValue(new Promise((resolve) => (resolveRefresh = resolve)));

    const first = requestAccessTokenRefreshOnce('stored-refresh-token');
    const second = requestAccessTokenRefreshOnce('stored-refresh-token');
    resolveRefresh({ data: { accessToken: 'refreshed-access-token' } });

    await expect(Promise.all([first, second])).resolves.toEqual([
      'refreshed-access-token',
      'refreshed-access-token',
    ]);
    expect(authPost).toHaveBeenCalledTimes(1);
  });
});
