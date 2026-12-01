import {
  AxiosHeaders,
  create,
  isAxiosError,
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios';

import { requestAccessTokenRefreshOnce } from '@/auth/authApi';
import {
  clearAuthTokens,
  getAccessToken,
  getAuthSessionVersion,
  getRefreshToken,
  saveAccessToken,
} from '@/auth/tokenStorage';

import { API_BASE_URL } from './config';

type RetryableRequest = InternalAxiosRequestConfig & { _retry?: boolean };
type AuthExpiredHandler = () => void;

let refreshPromise: Promise<string> | null = null;
let authExpiredHandler: AuthExpiredHandler | null = null;

export const apiClient = create({
  baseURL: API_BASE_URL,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});

export function setAuthExpiredHandler(handler: AuthExpiredHandler | null) {
  authExpiredHandler = handler;
}

async function expireSession(expectedSessionVersion: number) {
  if (getAuthSessionVersion() !== expectedSessionVersion) return;

  try {
    await clearAuthTokens();
  } finally {
    authExpiredHandler?.();
  }
}

async function refreshAccessToken() {
  const sessionVersion = getAuthSessionVersion();
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    await expireSession(sessionVersion);
    throw new Error('저장된 리프레시 토큰이 없습니다.');
  }

  try {
    const accessToken = await requestAccessTokenRefreshOnce(refreshToken);
    await saveAccessToken(accessToken, sessionVersion);
    return accessToken;
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 401) {
      await expireSession(sessionVersion);
    }
    throw error;
  }
}

function getRefreshPromise() {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

apiClient.interceptors.request.use(async (config) => {
  const accessToken = await getAccessToken();
  if (!accessToken) return config;

  config.headers = AxiosHeaders.from(config.headers);
  config.headers.set('Authorization', `Bearer ${accessToken}`);
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const request = error.config as RetryableRequest | undefined;
    if (error.response?.status !== 401 || !request || request._retry) {
      return Promise.reject(error);
    }

    request._retry = true;

    try {
      const failedAuthorization = AxiosHeaders.from(request.headers).get('Authorization');
      const currentAccessToken = await getAccessToken();

      if (!currentAccessToken && failedAuthorization) {
        throw error;
      }

      const accessToken =
        currentAccessToken && failedAuthorization !== `Bearer ${currentAccessToken}`
          ? currentAccessToken
          : await getRefreshPromise();

      request.headers = AxiosHeaders.from(request.headers);
      request.headers.set('Authorization', `Bearer ${accessToken}`);
      return apiClient.request(request);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  },
);
