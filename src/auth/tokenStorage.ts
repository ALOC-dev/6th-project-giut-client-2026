import * as SecureStore from 'expo-secure-store';

const LEGACY_ACCESS_TOKEN_KEY = 'giut.auth.access-token';
const REFRESH_TOKEN_KEY = 'giut.auth.refresh-token';
let memoryAccessToken: string | null = null;
// 갱신했지만 기기에 저장하지 못한 리프레시 토큰. 저장에 성공할 때까지 기기에 있는 것 대신 써요
let unsavedRefreshToken: string | null = null;
let removedLegacyAccessToken = false;
let authSessionVersion = 0;
// 저장, 읽기, 삭제를 부른 순서대로 하나씩 해요. 갱신한 토큰을 저장하는 중에 로그아웃하거나
// 다시 로그인해도, 늦게 끝난 저장이 나중 결과를 덮어쓰지 않아요
let storageQueue: Promise<unknown> = Promise.resolve();

function enqueueStorage<T>(task: () => Promise<T>): Promise<T> {
  const result = storageQueue.then(task);
  storageQueue = result.catch(() => {});
  return result;
}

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
  return enqueueStorage(
    async () => unsavedRefreshToken ?? (await SecureStore.getItemAsync(REFRESH_TOKEN_KEY)),
  );
}

export async function saveAuthTokens(tokens: AuthTokens) {
  try {
    await enqueueStorage(async () => {
      await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken);
      authSessionVersion += 1;
      unsavedRefreshToken = null;
      memoryAccessToken = tokens.accessToken;
    });
  } catch (error) {
    await clearAuthTokens();
    throw error;
  }
}

// 나중에 원인을 찾을 수 있게 개발 모드에서만 남겨요
// 오류 메시지에 토큰이 섞일 수 있어서 메시지는 빼고 오류 코드만 남겨요
function warnRefreshTokenNotSaved(error: unknown) {
  if (!__DEV__) return;
  const code =
    typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : 'UNKNOWN';
  console.warn(`[auth] 새 리프레시 토큰을 기기에 저장하지 못해 메모리에만 보관해요 (${code})`);
}

// 갱신한 토큰 저장. 서버가 갱신할 때마다 리프레시 토큰도 새로 주고 전에 쓴 것은 5분 뒤부터 거절해서,
// 둘 다 바꿔야 앱을 다시 켜도 로그인이 유지돼요
// 기기에 저장하지 못해도 실패로 보지 않고 메모리에 들고 계속 써요. 여기서 실패하면 요청마다 전 토큰으로
// 갱신을 되풀이하다가 5분 뒤 로그아웃돼요. 저장은 다음에 갱신할 때 다시 해요
// 대신 그 전에 앱을 끄면 새 토큰이 사라져서, 다시 로그인해야 할 수 있어요
export async function saveRefreshedTokens(tokens: AuthTokens, expectedSessionVersion: number) {
  const assertSameSession = () => {
    if (authSessionVersion !== expectedSessionVersion) throw new AuthSessionChangedError();
  };

  await enqueueStorage(async () => {
    assertSameSession();
    const saved = await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken).then(
      () => true,
      (error: unknown) => {
        warnRefreshTokenNotSaved(error);
        return false;
      },
    );
    // 저장하는 사이에 로그아웃했으면 토큰을 되살리지 않아요 (저장한 것은 뒤이어 지워져요)
    assertSameSession();
    unsavedRefreshToken = saved ? null : tokens.refreshToken;
    memoryAccessToken = tokens.accessToken;
  });
}

export async function clearAuthTokens() {
  authSessionVersion += 1;
  unsavedRefreshToken = null;
  memoryAccessToken = null;
  const [, refreshTokenDeletion] = await Promise.allSettled([
    SecureStore.deleteItemAsync(LEGACY_ACCESS_TOKEN_KEY),
    enqueueStorage(() => SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY)),
  ]);

  if (refreshTokenDeletion.status === 'rejected') {
    throw refreshTokenDeletion.reason;
  }
}
