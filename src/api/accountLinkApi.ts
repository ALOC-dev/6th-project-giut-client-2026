import { create, isAxiosError } from 'axios';

import { parseAuthTokens } from '@/auth/authApi';
import { saveAuthTokens } from '@/auth/tokenStorage';

import { apiClient } from './client';
import { API_BASE_URL } from './config';

// 연결 도중에 응답을 놓치면 연결됐는지 알 수 없어서 기본(10초)보다 길게 기다려요
const LINK_TIMEOUT_MS = 20_000;
const LINK_PATH = '/api/auth/account-link/mobile';
const EMAIL_PATH = '/api/members/university-email';

export type SocialProvider = 'KAKAO' | 'APPLE';

// 학교 이메일 번호는 맞았지만 그 이메일로 이미 가입한 계정이 있을 때(409), 기존 계정의 로그인 수단
// 연결할 수 없는 계정이면 서버가 accountLink를 주지 않아서 null이에요
export function getLinkableProvider(error: unknown): SocialProvider | null {
  if (!isAxiosError(error) || error.response?.status !== 409) return null;
  const body = error.response.data as { accountLink?: { provider?: unknown } | null } | null;
  const provider = body?.accountLink?.provider;
  return provider === 'KAKAO' || provider === 'APPLE' ? provider : null;
}

// 지금 로그인한 카카오, Apple을 기존 계정에 연결하고 기존 계정으로 로그인을 바꿔요
// 번호를 확인한 뒤 5분 안에 불러야 해요. 비어 있는 지금 계정은 서버가 지워요
export async function linkAccount() {
  const { data } = await apiClient.post<unknown>(LINK_PATH, undefined, {
    timeout: LINK_TIMEOUT_MS,
  });
  await saveAuthTokens(parseAuthTokens(data));
}

// apiClient는 항상 지금 로그인한 계정의 토큰을 붙이고, 401이면 그 토큰으로 다시 보내요
// 연결할 계정으로 보내는 요청이 지금 계정으로 나가지 않게 따로 써요
const pendingClient = create({
  baseURL: API_BASE_URL,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});
const withToken = (accessToken: string) => ({
  headers: { Authorization: `Bearer ${accessToken}` },
});

// 설정에서 연결하려고 로그인한, 아직 저장하지 않은 계정으로 보내는 요청
export const pendingAccountApi = {
  async getVerified(accessToken: string) {
    const { data } = await pendingClient.get<{ universityVerified: boolean }>(
      `${EMAIL_PATH}/status`,
      withToken(accessToken),
    );
    return data.universityVerified === true;
  },
  async sendCode(accessToken: string, universityEmail: string) {
    await pendingClient.post(`${EMAIL_PATH}/send`, { universityEmail }, withToken(accessToken));
  },
  async verifyCode(accessToken: string, universityEmail: string, code: string) {
    await pendingClient.post(
      `${EMAIL_PATH}/verify`,
      { universityEmail, code },
      withToken(accessToken),
    );
  },
  // linkAccount와 같아요. 성공하면 로그인을 서버가 준 기존 계정의 토큰으로 바꿔요
  async link(accessToken: string) {
    const { data } = await pendingClient.post<unknown>(LINK_PATH, undefined, {
      ...withToken(accessToken),
      timeout: LINK_TIMEOUT_MS,
    });
    await saveAuthTokens(parseAuthTokens(data));
  },
};
