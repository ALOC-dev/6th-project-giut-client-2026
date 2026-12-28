import { archiveAdminCompetitions } from '../adminCompetitionApi';
import { adminClient } from '../adminClient';

jest.mock('../adminClient', () => ({
  adminClient: { delete: jest.fn() },
}));

const deleteMock = jest.mocked(adminClient.delete);

describe('archiveAdminCompetitions', () => {
  beforeEach(() => deleteMock.mockReset());

  it('하나씩 지우고, 실패한 것은 따로 모아 돌려줘요', async () => {
    deleteMock.mockImplementation(async (url: string) => {
      if (url.endsWith('/2')) throw new Error('fail');
      return { data: null };
    });

    await expect(archiveAdminCompetitions([1, 2, 3])).resolves.toEqual({
      archivedIds: [1, 3],
      failedIds: [2],
    });
    expect(deleteMock).toHaveBeenCalledWith('/api/admin/competitions/1');
    expect(deleteMock).toHaveBeenCalledTimes(3);
  });

  it('정한 개수보다 많이 동시에 보내지 않아요', async () => {
    let running = 0;
    let maxRunning = 0;
    deleteMock.mockImplementation(async () => {
      running += 1;
      maxRunning = Math.max(maxRunning, running);
      await Promise.resolve();
      running -= 1;
      return { data: null };
    });

    await archiveAdminCompetitions([1, 2, 3, 4, 5, 6, 7], 3);
    expect(maxRunning).toBe(3);
    expect(deleteMock).toHaveBeenCalledTimes(7);
  });
});
