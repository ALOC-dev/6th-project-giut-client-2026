import { AxiosError, AxiosHeaders, create } from 'axios';

import { saveAuthTokens } from '@/auth/tokenStorage';

import { getLinkableProvider, linkAccount, pendingAccountApi } from '../accountLinkApi';
import { apiClient } from '../client';

jest.mock('axios', () => ({
  ...jest.requireActual('axios'),
  create: jest.fn(() => ({ post: jest.fn(), get: jest.fn() })),
}));
jest.mock('../client', () => ({ apiClient: { post: jest.fn() } }));
jest.mock('@/auth/authApi', () => ({ parseAuthTokens: (data: unknown) => data }));
jest.mock('@/auth/tokenStorage', () => ({ saveAuthTokens: jest.fn() }));

const pendingPost = jest.mocked(create).mock.results[0]?.value.post as jest.Mock;

function httpError(status: number, data: unknown) {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError('failed', undefined, config, undefined, {
    status,
    data,
    statusText: '',
    headers: {},
    config,
  });
}

describe('getLinkableProvider', () => {
  it('409에 accountLink가 있으면 기존 계정의 로그인 수단을 돌려줘요', () => {
    expect(getLinkableProvider(httpError(409, { accountLink: { provider: 'KAKAO' } }))).toBe(
      'KAKAO',
    );
  });

  it.each([
    httpError(409, { message: '이미 사용 중' }),
    httpError(409, null),
    httpError(400, { accountLink: { provider: 'KAKAO' } }),
    new Error('other'),
  ])('연결할 수 없으면 null이에요', (error) => {
    expect(getLinkableProvider(error)).toBeNull();
  });
});

describe('linkAccount', () => {
  it('연결하고 기존 계정의 토큰으로 바꿔요', async () => {
    const tokens = { accessToken: 'a', refreshToken: 'r' };
    jest.mocked(apiClient.post).mockResolvedValue({ data: tokens });
    await linkAccount();
    expect(apiClient.post).toHaveBeenCalledWith('/api/auth/account-link/mobile', undefined, {
      timeout: 20000,
    });
    expect(saveAuthTokens).toHaveBeenCalledWith(tokens);
  });
});

describe('pendingAccountApi', () => {
  it('지금 로그인이 아니라 연결할 계정의 토큰으로 연결해요', async () => {
    jest.mocked(apiClient.post).mockClear();
    const tokens = { accessToken: 'existing', refreshToken: 'r2' };
    pendingPost.mockResolvedValue({ data: tokens });
    await pendingAccountApi.link('pending');
    expect(pendingPost).toHaveBeenCalledWith('/api/auth/account-link/mobile', undefined, {
      headers: { Authorization: 'Bearer pending' },
      timeout: 20000,
    });
    expect(apiClient.post).not.toHaveBeenCalled();
    expect(saveAuthTokens).toHaveBeenLastCalledWith(tokens);
  });
});
