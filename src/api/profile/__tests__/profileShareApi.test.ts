import { apiClient } from '../../client';
import {
  createMyProfileShareLink,
  createUserProfileShareLink,
  getSharedProfile,
  getSharedProfileTarget,
} from '../profileShareApi';

jest.mock('../../client', () => ({
  apiClient: { get: jest.fn(), post: jest.fn() },
}));

const mockedGet = apiClient.get as jest.Mock;
const mockedPost = apiClient.post as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

describe('공유 링크 발급', () => {
  const link = { id: 1, token: 'abc', createdAt: '', expiresAt: '' };

  it('내 프로필 링크를 발급해요', async () => {
    mockedPost.mockResolvedValue({ data: link });
    await expect(createMyProfileShareLink()).resolves.toEqual(link);
    expect(mockedPost).toHaveBeenCalledWith('/api/users/me/profile-share-links');
  });

  it('다른 사용자 프로필 링크를 발급해요', async () => {
    mockedPost.mockResolvedValue({ data: link });
    await expect(createUserProfileShareLink(7)).resolves.toEqual(link);
    expect(mockedPost).toHaveBeenCalledWith('/api/users/7/profile-share-links');
  });
});

describe('공유 프로필 조회', () => {
  it('토큰을 인코딩해서 카드를 조회해요', async () => {
    const signal = new AbortController().signal;
    mockedGet.mockResolvedValue({ data: { nickname: '김기웃' } });
    await expect(getSharedProfile('a/b', signal)).resolves.toEqual({ nickname: '김기웃' });
    expect(mockedGet).toHaveBeenCalledWith('/api/profile/shares/a%2Fb', { signal });
  });

  it('링크가 가리키는 사용자를 조회해요', async () => {
    mockedGet.mockResolvedValue({ data: { userId: 7 } });
    await expect(getSharedProfileTarget('abc')).resolves.toEqual({ userId: 7 });
    expect(mockedGet).toHaveBeenCalledWith('/api/profile/shares/abc/target');
  });
});
