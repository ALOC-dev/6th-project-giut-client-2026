import { login } from '@react-native-seoul/kakao-login';
import { create, isAxiosError } from 'axios';

import { API_BASE_URL } from '@/api/config';

import {
  AuthSessionChangedError,
  clearAuthTokens,
  getAccessToken,
  getAuthSessionVersion,
  getRefreshToken,
  saveAccessToken,
  saveAuthTokens,
  type AuthTokens,
} from './tokenStorage';

type UnknownRecord = Record<string, unknown>;
export type AuthSessionRestoreResult =
  | 'authenticated'
  | 'unauthenticated'
  | 'network-unavailable'
  | 'server-unavailable'
  | 'storage-unavailable';
export type KakaoSignInErrorKind = 'cancelled' | 'sdk' | 'server' | 'response' | 'storage';

class AuthResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthResponseError';
  }
}

export class KakaoSignInError extends Error {
  constructor(public readonly kind: KakaoSignInErrorKind) {
    super(`Kakao sign-in failed: ${kind}`);
    this.name = 'KakaoSignInError';
  }
}

let refreshRequest: Promise<string> | null = null;

const authClient = create({
  baseURL: API_BASE_URL,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null;
}

function isKakaoLoginCancellation(error: unknown) {
  if (!isRecord(error)) return false;

  return [error.code, error.name, error.reason, error.message]
    .filter((value): value is string => typeof value === 'string')
    .some((value) => {
      const normalized = value.toLowerCase();
      return normalized.includes('cancel') || normalized.includes('취소');
    });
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
    throw new AuthResponseError('인증 서버 응답에 토큰이 없습니다.');
  }

  return { accessToken, refreshToken };
}

export function parseAccessToken(payload: unknown) {
  const container = findTokenContainer(payload);
  const accessToken = container?.accessToken;

  if (typeof accessToken !== 'string') {
    throw new AuthResponseError('토큰 갱신 응답에 액세스 토큰이 없습니다.');
  }

  return accessToken;
}

export async function signInWithKakao() {
  let kakaoAccessToken: string;

  try {
    const kakaoToken = await login();
    kakaoAccessToken = kakaoToken.accessToken;
  } catch (error) {
    throw new KakaoSignInError(isKakaoLoginCancellation(error) ? 'cancelled' : 'sdk');
  }

  let response;
  try {
    response = await authClient.post('/api/oauth/kakao/mobile', { kakaoAccessToken });
  } catch {
    throw new KakaoSignInError('server');
  }

  let tokens: AuthTokens;
  try {
    tokens = parseAuthTokens(response.data);
  } catch {
    throw new KakaoSignInError('response');
  }

  try {
    await saveAuthTokens(tokens);
  } catch {
    throw new KakaoSignInError('storage');
  }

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
  const sessionVersion = getAuthSessionVersion();

  try {
    const accessToken = await getAccessToken();
    if (accessToken) return 'authenticated';

    const refreshToken = await getRefreshToken();
    if (!refreshToken) return 'unauthenticated';

    const refreshedAccessToken = await requestAccessTokenRefreshOnce(refreshToken);
    await saveAccessToken(refreshedAccessToken, sessionVersion);
    return 'authenticated';
  } catch (error) {
    if (error instanceof AuthSessionChangedError) {
      return (await getAccessToken()) ? 'authenticated' : 'unauthenticated';
    }

    if (isAxiosError(error) && error.response?.status === 401) {
      if (getAuthSessionVersion() !== sessionVersion) {
        return (await getAccessToken()) ? 'authenticated' : 'unauthenticated';
      }

      try {
        await clearAuthTokens();
        return 'unauthenticated';
      } catch {
        return 'storage-unavailable';
      }
    }

    if (isAxiosError(error)) {
      return error.response ? 'server-unavailable' : 'network-unavailable';
    }

    return error instanceof AuthResponseError ? 'server-unavailable' : 'storage-unavailable';
  }
}
