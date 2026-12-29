import { apiClient } from '../../client';
import type { ActivityHistory } from '../../profile/types';
import {
  createActivityHistory,
  deleteActivityHistory,
  getMyActivityHistories,
  updateActivityHistory,
} from '../activityHistoryApi';
import type { ActivityHistoryRequest } from '../types';

jest.mock('../../client', () => ({
  apiClient: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const mockedGet = apiClient.get as jest.Mock;
const mockedPost = apiClient.post as jest.Mock;
const mockedPut = apiClient.put as jest.Mock;
const mockedDelete = apiClient.delete as jest.Mock;

const history: ActivityHistory = {
  id: 1,
  category: 'AWARD',
  categoryName: '수상',
  title: '서울시 데이터 활용 공모전 우수상',
  organization: '서울특별시',
  startMonth: '2025-03',
  endMonth: '2025-03',
};

const request: ActivityHistoryRequest = {
  category: 'AWARD',
  title: '서울시 데이터 활용 공모전 우수상',
  organization: '서울특별시',
  startMonth: '2025-03',
  endMonth: '2025-03',
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('activity history api', () => {
  it('loads my activity histories', async () => {
    mockedGet.mockResolvedValue({ data: { activityHistories: [history] } });

    await expect(getMyActivityHistories()).resolves.toEqual([history]);
    expect(mockedGet).toHaveBeenCalledWith('/api/users/me/activity-histories');
  });

  it('adds one', async () => {
    mockedPost.mockResolvedValue({ data: history });

    await expect(createActivityHistory(request)).resolves.toEqual(history);
    expect(mockedPost).toHaveBeenCalledWith('/api/users/me/activity-histories', request);
  });

  it('updates one', async () => {
    mockedPut.mockResolvedValue({ data: history });

    await expect(updateActivityHistory(1, request)).resolves.toEqual(history);
    expect(mockedPut).toHaveBeenCalledWith('/api/users/me/activity-histories/1', request);
  });

  it('deletes one', async () => {
    mockedDelete.mockResolvedValue({ status: 204 });

    await expect(deleteActivityHistory(1)).resolves.toBeUndefined();
    expect(mockedDelete).toHaveBeenCalledWith('/api/users/me/activity-histories/1');
  });
});
