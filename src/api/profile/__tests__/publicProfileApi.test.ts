import { apiClient } from '../../client';
import { blockUser, cancelProfileRecommendation, recommendProfile } from '../publicProfileApi';
import type { BlockStatus, RecommendationStatus } from '../types';

jest.mock('../../client', () => ({
  apiClient: { post: jest.fn(), delete: jest.fn() },
}));

const mockedPost = apiClient.post as jest.Mock;
const mockedDelete = apiClient.delete as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

describe('recommendProfile', () => {
  it('recommends the user and returns the new status', async () => {
    const status: RecommendationStatus = { userId: 7, recommended: true, recommendationCount: 4 };
    mockedPost.mockResolvedValue({ data: status });

    await expect(recommendProfile(7)).resolves.toEqual(status);
    expect(mockedPost).toHaveBeenCalledWith('/api/profile/7/recommendations');
  });
});

describe('cancelProfileRecommendation', () => {
  it('cancels the recommendation and returns the new status', async () => {
    const status: RecommendationStatus = { userId: 7, recommended: false, recommendationCount: 3 };
    mockedDelete.mockResolvedValue({ data: status });

    await expect(cancelProfileRecommendation(7)).resolves.toEqual(status);
    expect(mockedDelete).toHaveBeenCalledWith('/api/profile/7/recommendations');
  });
});

describe('blockUser', () => {
  it('blocks the user and returns the block status', async () => {
    const status: BlockStatus = { userId: 7, blocked: true };
    mockedPost.mockResolvedValue({ data: status });

    await expect(blockUser(7)).resolves.toEqual(status);
    expect(mockedPost).toHaveBeenCalledWith('/api/users/7/block');
  });
});
