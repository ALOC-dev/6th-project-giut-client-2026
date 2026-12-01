import * as SecureStore from 'expo-secure-store';

const LEGACY_ACCESS_TOKEN_KEY = 'giut.auth.access-token';
const REFRESH_TOKEN_KEY = 'giut.auth.refresh-token';
let memoryAccessToken: string | null = null;
let removedLegacyAccessToken = false;
let authSessionVersion = 0;

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export class AuthSessionChangedError extends Error {
  constructor() {
    super('The authentication session changed while refreshing the access token.');
    this.name = 'AuthSessionChangedError';
  }
}

export async function getAccessToken() {
  return memoryAccessToken;
}

export function getAuthSessionVersion() {
  return authSessionVersion;
}

export async function getRefreshToken() {
  if (!removedLegacyAccessToken) {
    removedLegacyAccessToken = true;
    await SecureStore.deleteItemAsync(LEGACY_ACCESS_TOKEN_KEY).catch(() => {});
  }
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function saveAuthTokens(tokens: AuthTokens) {
  try {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken);
    authSessionVersion += 1;
    memoryAccessToken = tokens.accessToken;
  } catch (error) {
    await clearAuthTokens();
    throw error;
  }
}

export async function saveAccessToken(accessToken: string, expectedSessionVersion: number) {
  if (authSessionVersion !== expectedSessionVersion) {
    throw new AuthSessionChangedError();
  }
  memoryAccessToken = accessToken;
}

export async function clearAuthTokens() {
  authSessionVersion += 1;
  memoryAccessToken = null;
  const [, refreshTokenDeletion] = await Promise.allSettled([
    SecureStore.deleteItemAsync(LEGACY_ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
  ]);

  if (refreshTokenDeletion.status === 'rejected') {
    throw refreshTokenDeletion.reason;
  }
}
