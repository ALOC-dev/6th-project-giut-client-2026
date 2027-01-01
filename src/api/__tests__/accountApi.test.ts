import { logout, withdraw } from '../accountApi';
import { apiClient } from '../client';

jest.mock('../client', () => ({ apiClient: { post: jest.fn(), delete: jest.fn() } }));

describe('logout', () => {
  it('본문 없이 로그아웃을 요청해요', async () => {
    jest.mocked(apiClient.post).mockResolvedValue({ status: 204 });
    await logout();
    expect(apiClient.post).toHaveBeenCalledWith('/api/auth/logout', undefined, { timeout: 5000 });
  });
});

describe('withdraw', () => {
  it('내 계정 삭제를 요청해요', async () => {
    jest.mocked(apiClient.delete).mockResolvedValue({ status: 204 });
    await withdraw();
    expect(apiClient.delete).toHaveBeenCalledWith('/api/users/me', { timeout: 20000 });
  });
});
