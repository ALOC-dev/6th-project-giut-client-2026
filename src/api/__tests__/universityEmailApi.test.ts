import { apiClient } from '../client';
import {
  getUniversityVerified,
  sendUniversityEmailCode,
  verifyUniversityEmailCode,
} from '../universityEmailApi';

jest.mock('../client', () => ({
  apiClient: { get: jest.fn(), post: jest.fn() },
}));

const client = jest.mocked(apiClient);

describe('universityEmailApi', () => {
  beforeEach(() => jest.clearAllMocks());

  it('학교 이메일로 인증코드 발송을 요청한다', async () => {
    client.post.mockResolvedValue({
      data: { universityEmail: 'giut@uos.ac.kr', expiresAt: '2026-09-08T14:00:00' },
    });

    await expect(sendUniversityEmailCode('giut@uos.ac.kr')).resolves.toEqual({
      universityEmail: 'giut@uos.ac.kr',
      expiresAt: '2026-09-08T14:00:00',
    });
    expect(client.post).toHaveBeenCalledWith('/api/members/university-email/send', {
      universityEmail: 'giut@uos.ac.kr',
    });
  });

  it('이메일과 인증코드를 함께 보내 인증한다', async () => {
    client.post.mockResolvedValue({
      data: { userId: 1, universityEmail: 'giut@uos.ac.kr', universityVerifiedAt: '2026-09-08' },
    });

    await verifyUniversityEmailCode('giut@uos.ac.kr', '123456');

    expect(client.post).toHaveBeenCalledWith('/api/members/university-email/verify', {
      universityEmail: 'giut@uos.ac.kr',
      code: '123456',
    });
  });

  it('인증 상태를 불리언으로 돌려준다', async () => {
    client.get.mockResolvedValueOnce({ data: { universityVerified: true } });
    client.get.mockResolvedValueOnce({ data: {} });

    await expect(getUniversityVerified()).resolves.toBe(true);
    await expect(getUniversityVerified()).resolves.toBe(false);
    expect(client.get).toHaveBeenCalledWith('/api/members/university-email/status');
  });

  it('요청 실패는 그대로 던진다', async () => {
    const error = new Error('network');
    client.post.mockRejectedValue(error);

    await expect(sendUniversityEmailCode('giut@uos.ac.kr')).rejects.toBe(error);
  });
});
