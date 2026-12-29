import { apiClient } from '../../client';
import { getMyInterests, updateMyInterests } from '../interestApi';
import type { MyInterests } from '../types';

jest.mock('../../client', () => ({
  apiClient: { get: jest.fn(), put: jest.fn() },
}));

const mockedGet = apiClient.get as jest.Mock;
const mockedPut = apiClient.put as jest.Mock;

const interests: MyInterests = {
  maxCount: 3,
  selectedTagIds: [2],
  options: [
    { id: 1, type: 'INTEREST', name: '기획/아이디어' },
    { id: 2, type: 'INTEREST', name: 'AI/데이터' },
  ],
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('getMyInterests', () => {
  it('loads the options, my picks, and the max count', async () => {
    const signal = new AbortController().signal;
    mockedGet.mockResolvedValue({ data: interests });

    await expect(getMyInterests(signal)).resolves.toEqual(interests);
    expect(mockedGet).toHaveBeenCalledWith('/api/users/me/interests', { signal });
  });
});

describe('updateMyInterests', () => {
  it('replaces my interests with the sent ids and returns the saved state', async () => {
    mockedPut.mockResolvedValue({ data: { ...interests, selectedTagIds: [1, 2] } });

    await expect(updateMyInterests([1, 2])).resolves.toEqual({
      ...interests,
      selectedTagIds: [1, 2],
    });
    expect(mockedPut).toHaveBeenCalledWith('/api/users/me/interests', { interestTagIds: [1, 2] });
  });
});
