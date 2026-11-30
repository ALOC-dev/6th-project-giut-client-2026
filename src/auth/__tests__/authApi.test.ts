import { parseAccessToken, parseAuthTokens } from '../authApi';

jest.mock('@react-native-seoul/kakao-login', () => ({ login: jest.fn() }));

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
