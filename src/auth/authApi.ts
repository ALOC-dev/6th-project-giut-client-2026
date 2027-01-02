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
  saveAuthTokens,
  saveRefreshedTokens,
  type AuthTokens,
} from './tokenStorage';

type UnknownRecord = Record<string, unknown>;
export type AuthSessionRestoreResult =
  | 'authenticated'
  | 'unauthenticated'
  | 'network-unavailable'
  | 'server-unavailable'
  | 'storage-unavailable';
/** 소셜 로그인이 실패한 이유. 카카오와 Apple이 같이 써요. */
export type SignInErrorKind =
  'cancelled' | 'sdk' | 'network' | 'unauthorized' | 'conflict' | 'server' | 'response' | 'storage';
export type KakaoSignInErrorKind = SignInErrorKind;
export type AppleSignInErrorKind = SignInErrorKind;
type TokenExchangeErrorKind = Extract<SignInErrorKind, 'server' | 'response' | 'storage'>;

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

let refreshRequest: Promise<AuthTokens> | null = null;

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

async function exchangeForAuthTokens(
  path: string,
  body: Record<string, unknown>,
  toError: (kind: TokenExchangeErrorKind, cause?: unknown) => Error,
  save: boolean,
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

  if (!save) return tokens;

  try {
    await saveAuthTokens(tokens);
  } catch {
    throw toError('storage');
  }

  return tokens;
}

// save를 끄면 토큰을 저장하지 않고 돌려주기만 해요. 설정에서 다른 로그인을 연결할 때,
// 지금 로그인은 그대로 두려고 써요
type SignInOptions = { save?: boolean };

export async function signInWithKakao({ save = true }: SignInOptions = {}) {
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
    (kind, cause) => new KakaoSignInError(toSignInErrorKind(kind, cause)),
    save,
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

/** 기웃 서버와 토큰을 바꾸다 실패한 이유를 응답 상태로 나눠요 (응답이 없으면 네트워크, 401, 409). */
function toSignInErrorKind(kind: TokenExchangeErrorKind, cause?: unknown): SignInErrorKind {
  if (kind !== 'server' || !isAxiosError(cause)) return kind;

  const status = cause.response?.status;
  if (status === undefined) return 'network';
  if (status === 401) return 'unauthorized';
  if (status === 409) return 'conflict';
  return 'server';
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

export async function signInWithApple({ save = true }: SignInOptions = {}) {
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
    (kind, cause) => new AppleSignInError(toSignInErrorKind(kind, cause)),
    save,
  );

  await clearPendingAppleName();
  return tokens;
}

export async function requestTokenRefresh(refreshToken: string) {
  const response = await authClient.post('/api/auth/refresh', { refreshToken });
  return parseAuthTokens(response.data);
}

export function requestTokenRefreshOnce(refreshToken: string) {
  if (!refreshRequest) {
    refreshRequest = requestTokenRefresh(refreshToken).finally(() => {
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

    const tokens = await requestTokenRefreshOnce(refreshToken);
    await saveRefreshedTokens(tokens, sessionVersion);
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
