import { create } from 'axios';

import { parseAccessToken, parseAuthTokens, restoreAuthSession } from '../authApi';
import { clearAuthTokens, getAccessToken, getRefreshToken, saveAccessToken } from '../tokenStorage';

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
  getRefreshToken: jest.fn(),
  saveAccessToken: jest.fn(),
  saveAuthTokens: jest.fn(),
}));

const authPost = jest.mocked(create).mock.results[0]?.value.post as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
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

describe('auth session restoration', () => {
  it('keeps the session when an access token is stored', async () => {
    jest.mocked(getAccessToken).mockResolvedValue('stored-access-token');

    await expect(restoreAuthSession()).resolves.toBe(true);
    expect(getRefreshToken).not.toHaveBeenCalled();
    expect(authPost).not.toHaveBeenCalled();
  });

  it('returns an unauthenticated state when no tokens are stored', async () => {
    jest.mocked(getAccessToken).mockResolvedValue(null);
    jest.mocked(getRefreshToken).mockResolvedValue(null);

    await expect(restoreAuthSession()).resolves.toBe(false);
    expect(authPost).not.toHaveBeenCalled();
  });

  it('restores the session with a refresh token', async () => {
    jest.mocked(getAccessToken).mockResolvedValue(null);
    jest.mocked(getRefreshToken).mockResolvedValue('stored-refresh-token');
    authPost.mockResolvedValue({ data: { accessToken: 'refreshed-access-token' } });

    await expect(restoreAuthSession()).resolves.toBe(true);
    expect(authPost).toHaveBeenCalledWith('/api/auth/refresh', {
      refreshToken: 'stored-refresh-token',
    });
    expect(saveAccessToken).toHaveBeenCalledWith('refreshed-access-token');
  });

  it('clears stored tokens when refresh authentication is rejected', async () => {
    jest.mocked(getAccessToken).mockResolvedValue(null);
    jest.mocked(getRefreshToken).mockResolvedValue('expired-refresh-token');
    authPost.mockRejectedValue({ isAxiosError: true, response: { status: 401 } });

    await expect(restoreAuthSession()).resolves.toBe(false);
    expect(clearAuthTokens).toHaveBeenCalledTimes(1);
  });
});
