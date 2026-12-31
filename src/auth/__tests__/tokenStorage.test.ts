import * as SecureStore from 'expo-secure-store';

import {
  clearAuthTokens,
  getAccessToken,
  getAuthSessionVersion,
  getRefreshToken,
  saveAuthTokens,
  saveRefreshedTokens,
} from '../tokenStorage';

jest.mock('expo-secure-store', () => ({
  deleteItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));

const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
afterAll(() => warnSpy.mockRestore());

beforeEach(async () => {
  jest.clearAllMocks();
  jest.mocked(SecureStore.deleteItemAsync).mockResolvedValue();
  jest.mocked(SecureStore.setItemAsync).mockResolvedValue();
  await clearAuthTokens();
  jest.clearAllMocks();
});

describe('auth token storage', () => {
  it('keeps the access token in memory and persists only the refresh token', async () => {
    jest.mocked(SecureStore.setItemAsync).mockResolvedValue();

    await saveAuthTokens({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });

    await expect(getAccessToken()).resolves.toBe('access-token');
    expect(SecureStore.setItemAsync).toHaveBeenCalledTimes(1);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'giut.auth.refresh-token',
      'refresh-token',
    );
  });

  it('reads the refresh token from secure storage', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue('refresh-token');

    await expect(getRefreshToken()).resolves.toBe('refresh-token');
    expect(SecureStore.getItemAsync).toHaveBeenCalledWith('giut.auth.refresh-token');
  });

  it('replaces both tokens after refresh', async () => {
    await saveRefreshedTokens(
      { accessToken: 'refreshed-access-token', refreshToken: 'new-refresh-token' },
      getAuthSessionVersion(),
    );

    await expect(getAccessToken()).resolves.toBe('refreshed-access-token');
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'giut.auth.refresh-token',
      'new-refresh-token',
    );
  });

  it('does not keep an access token when refresh token storage fails', async () => {
    jest.mocked(SecureStore.setItemAsync).mockRejectedValue(new Error('SecureStore failed'));

    await expect(
      saveAuthTokens({ accessToken: 'access-token', refreshToken: 'refresh-token' }),
    ).rejects.toThrow('SecureStore failed');

    await expect(getAccessToken()).resolves.toBeNull();
  });

  it('clears memory and the stored refresh token', async () => {
    await saveRefreshedTokens(
      { accessToken: 'access-token', refreshToken: 'new-refresh-token' },
      getAuthSessionVersion(),
    );
    await clearAuthTokens();

    await expect(getAccessToken()).resolves.toBeNull();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('giut.auth.access-token');
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('giut.auth.refresh-token');
  });

  it('reports a refresh token deletion failure after clearing memory', async () => {
    jest.mocked(SecureStore.deleteItemAsync).mockImplementation(async (key) => {
      if (key === 'giut.auth.refresh-token') throw new Error('SecureStore deletion failed');
    });
    await saveRefreshedTokens(
      { accessToken: 'access-token', refreshToken: 'new-refresh-token' },
      getAuthSessionVersion(),
    );

    await expect(clearAuthTokens()).rejects.toThrow('SecureStore deletion failed');
    await expect(getAccessToken()).resolves.toBeNull();
  });

  it('rejects an access token returned after the session was cleared', async () => {
    const refreshSessionVersion = getAuthSessionVersion();

    await clearAuthTokens();

    await expect(
      saveRefreshedTokens(
        { accessToken: 'late-access-token', refreshToken: 'new-refresh-token' },
        refreshSessionVersion,
      ),
    ).rejects.toThrow('The authentication session changed while refreshing the access token.');
    await expect(getAccessToken()).resolves.toBeNull();
  });

  it('does not write a refreshed token over a session that was cleared first', async () => {
    const version = getAuthSessionVersion();
    await clearAuthTokens();

    await expect(
      saveRefreshedTokens({ accessToken: 'late', refreshToken: 'late' }, version),
    ).rejects.toThrow();
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it('deletes the refreshed token when logout happens while it is being stored', async () => {
    const stored = new Map<string, string>();
    let finishWrite!: () => void;
    jest.mocked(SecureStore.setItemAsync).mockImplementationOnce(async (key, value) => {
      await new Promise<void>((resolve) => (finishWrite = resolve));
      stored.set(key, value);
    });
    jest.mocked(SecureStore.deleteItemAsync).mockImplementation(async (key) => {
      stored.delete(key);
    });

    const saving = saveRefreshedTokens(
      { accessToken: 'late', refreshToken: 'late' },
      getAuthSessionVersion(),
    );
    const rejected = expect(saving).rejects.toThrow('The authentication session changed');
    await Promise.resolve();
    const clearing = clearAuthTokens();
    finishWrite();
    await Promise.all([rejected, clearing]);

    await expect(getAccessToken()).resolves.toBeNull();
    expect(stored.size).toBe(0);
  });

  it('keeps a newer login when an old refresh finishes at the same time', async () => {
    const version = getAuthSessionVersion();
    const login = saveAuthTokens({ accessToken: 'login', refreshToken: 'login-refresh' });
    const refresh = saveRefreshedTokens({ accessToken: 'late', refreshToken: 'late' }, version);

    await expect(refresh).rejects.toThrow('The authentication session changed');
    await login;
    await expect(getAccessToken()).resolves.toBe('login');
    expect(SecureStore.setItemAsync).toHaveBeenCalledTimes(1);
  });

  it('keeps using refreshed tokens from memory when they cannot be stored', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue('old-refresh');
    jest.mocked(SecureStore.setItemAsync).mockRejectedValueOnce(new Error('SecureStore failed'));

    await saveRefreshedTokens(
      { accessToken: 'new', refreshToken: 'new-refresh' },
      getAuthSessionVersion(),
    );

    await expect(getAccessToken()).resolves.toBe('new');
    await expect(getRefreshToken()).resolves.toBe('new-refresh');
  });

  it('logs a storage failure with its code but without the tokens', async () => {
    jest
      .mocked(SecureStore.setItemAsync)
      .mockRejectedValueOnce(
        Object.assign(new Error('failed: secret-refresh'), { code: 'ERR_KEYCHAIN' }),
      );

    await saveRefreshedTokens(
      { accessToken: 'secret-access', refreshToken: 'secret-refresh' },
      getAuthSessionVersion(),
    );

    expect(warnSpy).toHaveBeenCalledTimes(1);
    const logged = JSON.stringify(warnSpy.mock.calls);
    expect(logged).toContain('ERR_KEYCHAIN');
    expect(logged).not.toContain('secret');
  });

  it('reads from the device again once a later refresh is stored', async () => {
    const version = getAuthSessionVersion();
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue('stored-refresh');
    jest.mocked(SecureStore.setItemAsync).mockRejectedValueOnce(new Error('SecureStore failed'));
    await saveRefreshedTokens({ accessToken: 'new', refreshToken: 'unsaved' }, version);
    await saveRefreshedTokens({ accessToken: 'newer', refreshToken: 'stored-refresh' }, version);

    await expect(getRefreshToken()).resolves.toBe('stored-refresh');
  });

  it('forgets unsaved tokens on logout', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue(null);
    jest.mocked(SecureStore.setItemAsync).mockRejectedValueOnce(new Error('SecureStore failed'));
    await saveRefreshedTokens(
      { accessToken: 'new', refreshToken: 'unsaved' },
      getAuthSessionVersion(),
    );
    await clearAuthTokens();

    await expect(getAccessToken()).resolves.toBeNull();
    await expect(getRefreshToken()).resolves.toBeNull();
  });

  it('does not revive the session when logout happens during a failing write', async () => {
    let failWrite!: (error: Error) => void;
    jest
      .mocked(SecureStore.setItemAsync)
      .mockReturnValueOnce(new Promise((_, reject) => (failWrite = reject)));
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue(null);

    const saving = saveRefreshedTokens(
      { accessToken: 'late', refreshToken: 'late' },
      getAuthSessionVersion(),
    );
    const rejected = expect(saving).rejects.toThrow('The authentication session changed');
    await Promise.resolve();
    const clearing = clearAuthTokens();
    failWrite(new Error('SecureStore failed'));
    await Promise.all([rejected, clearing]);

    await expect(getAccessToken()).resolves.toBeNull();
    await expect(getRefreshToken()).resolves.toBeNull();
  });
});
