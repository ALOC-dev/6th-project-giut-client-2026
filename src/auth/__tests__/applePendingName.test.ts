import * as SecureStore from 'expo-secure-store';

import {
  clearPendingAppleName,
  getPendingAppleName,
  savePendingAppleName,
} from '../applePendingName';

jest.mock('expo-secure-store', () => ({
  deleteItemAsync: jest.fn(() => Promise.resolve()),
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(() => Promise.resolve()),
}));

beforeEach(() => jest.clearAllMocks());

describe('Apple pending name storage', () => {
  it('stores the name with the Apple user id', async () => {
    await savePendingAppleName('apple-user', { givenName: '길동', familyName: '홍' });

    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'giut.auth.apple-pending-name',
      JSON.stringify({ user: 'apple-user', givenName: '길동', familyName: '홍' }),
    );
  });

  it('returns the stored name only for the same Apple user', async () => {
    jest
      .mocked(SecureStore.getItemAsync)
      .mockResolvedValue(
        JSON.stringify({ user: 'apple-user', givenName: '길동', familyName: '홍' }),
      );

    await expect(getPendingAppleName('apple-user')).resolves.toEqual({
      givenName: '길동',
      familyName: '홍',
    });
    await expect(getPendingAppleName('other-user')).resolves.toBeNull();
  });

  it('ignores a broken stored value', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue('not-json');

    await expect(getPendingAppleName('apple-user')).resolves.toBeNull();
  });

  it('does not fail when secure storage fails', async () => {
    jest.mocked(SecureStore.setItemAsync).mockRejectedValue(new Error('failed'));
    jest.mocked(SecureStore.deleteItemAsync).mockRejectedValue(new Error('failed'));

    await expect(
      savePendingAppleName('apple-user', { givenName: '길동', familyName: '홍' }),
    ).resolves.toBeUndefined();
    await expect(clearPendingAppleName()).resolves.toBeUndefined();
  });
});
