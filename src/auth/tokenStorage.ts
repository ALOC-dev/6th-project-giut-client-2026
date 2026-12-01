import * as SecureStore from 'expo-secure-store';

const LEGACY_ACCESS_TOKEN_KEY = 'giut.auth.access-token';
const REFRESH_TOKEN_KEY = 'giut.auth.refresh-token';
let memoryAccessToken: string | null = null;
let removedLegacyAccessToken = false;

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export async function getAccessToken() {
  return memoryAccessToken;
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
    memoryAccessToken = tokens.accessToken;
  } catch (error) {
    await clearAuthTokens();
    throw error;
  }
}

export async function saveAccessToken(accessToken: string) {
  memoryAccessToken = accessToken;
}

export async function clearAuthTokens() {
  memoryAccessToken = null;
  await Promise.allSettled([
    SecureStore.deleteItemAsync(LEGACY_ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
  ]);
}
