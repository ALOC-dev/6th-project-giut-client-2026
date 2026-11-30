import { login } from '@react-native-seoul/kakao-login';
import { create, isAxiosError } from 'axios';

import { API_BASE_URL } from '@/api/config';

import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  saveAccessToken,
  saveAuthTokens,
  type AuthTokens,
} from './tokenStorage';

type UnknownRecord = Record<string, unknown>;
export type AuthSessionRestoreResult = 'authenticated' | 'unauthenticated' | 'unavailable';

let refreshRequest: Promise<string> | null = null;

const authClient = create({
  baseURL: API_BASE_URL,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null;
}

function findTokenContainer(payload: unknown): UnknownRecord | null {
  if (!isRecord(payload)) return null;

  const candidates = [payload.data, payload.result, payload];
  return candidates.find(isRecord) ?? null;
}

export function parseAuthTokens(payload: unknown): AuthTokens {
  const container = findTokenContainer(payload);
  const accessToken = container?.accessToken;
  const refreshToken = container?.refreshToken;

  if (typeof accessToken !== 'string' || typeof refreshToken !== 'string') {
    throw new Error('인증 서버 응답에 토큰이 없습니다.');
  }

  return { accessToken, refreshToken };
}

export function parseAccessToken(payload: unknown) {
  const container = findTokenContainer(payload);
  const accessToken = container?.accessToken;

  if (typeof accessToken !== 'string') {
    throw new Error('토큰 갱신 응답에 액세스 토큰이 없습니다.');
  }

  return accessToken;
}

export async function signInWithKakao() {
  const kakaoToken = await login();
  const response = await authClient.post('/api/oauth/kakao/mobile', {
    kakaoAccessToken: kakaoToken.accessToken,
  });
  const tokens = parseAuthTokens(response.data);

  await saveAuthTokens(tokens);
  return tokens;
}

export async function requestAccessTokenRefresh(refreshToken: string) {
  const response = await authClient.post('/api/auth/refresh', { refreshToken });
  return parseAccessToken(response.data);
}

export function requestAccessTokenRefreshOnce(refreshToken: string) {
  if (!refreshRequest) {
    refreshRequest = requestAccessTokenRefresh(refreshToken).finally(() => {
      refreshRequest = null;
    });
  }
  return refreshRequest;
}

export async function restoreAuthSession(): Promise<AuthSessionRestoreResult> {
  try {
    const accessToken = await getAccessToken();
    if (accessToken) return 'authenticated';

    const refreshToken = await getRefreshToken();
    if (!refreshToken) return 'unauthenticated';

    const refreshedAccessToken = await requestAccessTokenRefreshOnce(refreshToken);
    await saveAccessToken(refreshedAccessToken);
    return 'authenticated';
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 401) {
      await clearAuthTokens();
      return 'unauthenticated';
    }
    return 'unavailable';
  }
}
