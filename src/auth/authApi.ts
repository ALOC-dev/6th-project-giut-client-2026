import { login } from '@react-native-seoul/kakao-login';
import { create, isAxiosError } from 'axios';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

import { API_BASE_URL } from '@/api/config';

import {
  clearPendingAppleName,
  getPendingAppleName,
  savePendingAppleName,
  type AppleName,
} from './applePendingName';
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
export type AppleSignInErrorKind =
  'cancelled' | 'sdk' | 'network' | 'unauthorized' | 'conflict' | 'server' | 'response' | 'storage';
type TokenExchangeErrorKind = Extract<KakaoSignInErrorKind, 'server' | 'response' | 'storage'>;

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

export class AppleSignInError extends Error {
  constructor(public readonly kind: AppleSignInErrorKind) {
    super(`Apple sign-in failed: ${kind}`);
    this.name = 'AppleSignInError';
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

async function exchangeForAuthTokens(
  path: string,
  body: Record<string, unknown>,
  toError: (kind: TokenExchangeErrorKind, cause?: unknown) => Error,
) {
  let response;
  try {
    response = await authClient.post(path, body);
  } catch (error) {
    throw toError('server', error);
  }

  let tokens: AuthTokens;
  try {
    tokens = parseAuthTokens(response.data);
  } catch {
    throw toError('response');
  }

  try {
    await saveAuthTokens(tokens);
  } catch {
    throw toError('storage');
  }

  return tokens;
}

export async function signInWithKakao() {
  let kakaoAccessToken: string;

  try {
    const kakaoToken = await login();
    kakaoAccessToken = kakaoToken.accessToken;
  } catch (error) {
    throw new KakaoSignInError(isKakaoLoginCancellation(error) ? 'cancelled' : 'sdk');
  }

  return exchangeForAuthTokens(
    '/api/oauth/kakao/mobile',
    { kakaoAccessToken },
    (kind) => new KakaoSignInError(kind),
  );
}

function isAppleLoginCancellation(error: unknown) {
  return isRecord(error) && error.code === 'ERR_REQUEST_CANCELED';
}

export async function isAppleSignInAvailable() {
  if (Platform.OS !== 'ios') return false;

  try {
    return await AppleAuthentication.isAvailableAsync();
  } catch {
    return false;
  }
}

function toAppleSignInError(kind: TokenExchangeErrorKind, cause?: unknown) {
  if (kind !== 'server' || !isAxiosError(cause)) return new AppleSignInError(kind);

  const status = cause.response?.status;
  if (status === undefined) return new AppleSignInError('network');
  if (status === 401) return new AppleSignInError('unauthorized');
  if (status === 409) return new AppleSignInError('conflict');
  return new AppleSignInError('server');
}

async function resolveAppleName(credential: AppleAuthentication.AppleAuthenticationCredential) {
  const name: AppleName = {
    givenName: credential.fullName?.givenName ?? null,
    familyName: credential.fullName?.familyName ?? null,
  };

  if (name.givenName || name.familyName) {
    await savePendingAppleName(credential.user, name);
    return name;
  }

  return (await getPendingAppleName(credential.user)) ?? name;
}

export async function signInWithApple() {
  const nonce = Crypto.randomUUID();
  let credential: AppleAuthentication.AppleAuthenticationCredential;

  try {
    const hashedNonce = (
      await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce)
    ).toLowerCase();
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
  } catch (error) {
    throw new AppleSignInError(isAppleLoginCancellation(error) ? 'cancelled' : 'sdk');
  }

  const { identityToken, authorizationCode } = credential;
  if (!identityToken || !authorizationCode) {
    throw new AppleSignInError('sdk');
  }

  const name = await resolveAppleName(credential);
  const tokens = await exchangeForAuthTokens(
    '/api/oauth/apple/mobile',
    { identityToken, authorizationCode, nonce, ...name },
    toAppleSignInError,
  );

  await clearPendingAppleName();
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
