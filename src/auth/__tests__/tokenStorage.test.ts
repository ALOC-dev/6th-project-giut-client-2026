import * as SecureStore from 'expo-secure-store';

import {
  clearAuthTokens,
  getAccessToken,
  getAuthSessionVersion,
  getRefreshToken,
  saveAccessToken,
  saveAuthTokens,
} from '../tokenStorage';

jest.mock('expo-secure-store', () => ({
  deleteItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));

beforeEach(async () => {
  jest.clearAllMocks();
  jest.mocked(SecureStore.deleteItemAsync).mockResolvedValue();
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

  it('replaces the in-memory access token after refresh', async () => {
    await saveAccessToken('refreshed-access-token', getAuthSessionVersion());

    await expect(getAccessToken()).resolves.toBe('refreshed-access-token');
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it('does not keep an access token when refresh token storage fails', async () => {
    jest.mocked(SecureStore.setItemAsync).mockRejectedValue(new Error('SecureStore failed'));

    await expect(
      saveAuthTokens({ accessToken: 'access-token', refreshToken: 'refresh-token' }),
    ).rejects.toThrow('SecureStore failed');

    await expect(getAccessToken()).resolves.toBeNull();
  });

  it('clears memory and the stored refresh token', async () => {
    await saveAccessToken('access-token', getAuthSessionVersion());
    await clearAuthTokens();

    await expect(getAccessToken()).resolves.toBeNull();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('giut.auth.access-token');
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('giut.auth.refresh-token');
  });

  it('reports a refresh token deletion failure after clearing memory', async () => {
    jest.mocked(SecureStore.deleteItemAsync).mockImplementation(async (key) => {
      if (key === 'giut.auth.refresh-token') throw new Error('SecureStore deletion failed');
    });
    await saveAccessToken('access-token', getAuthSessionVersion());

    await expect(clearAuthTokens()).rejects.toThrow('SecureStore deletion failed');
    await expect(getAccessToken()).resolves.toBeNull();
  });

  it('rejects an access token returned after the session was cleared', async () => {
    const refreshSessionVersion = getAuthSessionVersion();

    await clearAuthTokens();

    await expect(saveAccessToken('late-access-token', refreshSessionVersion)).rejects.toThrow(
      'The authentication session changed while refreshing the access token.',
    );
    await expect(getAccessToken()).resolves.toBeNull();
  });
});
