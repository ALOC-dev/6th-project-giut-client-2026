import { apiClient } from '../../client';
import {
  blockUser,
  cancelProfileRecommendation,
  getBlockedUsers,
  getPublicProfiles,
  PUBLIC_PROFILE_PAGE_SIZE,
  recommendProfile,
  reportProfile,
  unblockUser,
} from '../publicProfileApi';
import type { BlockStatus, RecommendationStatus } from '../types';

jest.mock('../../client', () => ({
  apiClient: { get: jest.fn(), post: jest.fn(), delete: jest.fn() },
}));

const mockedGet = apiClient.get as jest.Mock;
const mockedPost = apiClient.post as jest.Mock;
const mockedDelete = apiClient.delete as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

describe('getPublicProfiles', () => {
  it('requests a page with filters as repeated query params', async () => {
    const signal = new AbortController().signal;
    mockedGet.mockResolvedValue({
      data: { profiles: null, page: 1, size: 20, totalElements: 0, totalPages: 0, hasNext: false },
    });

    await expect(
      getPublicProfiles(
        {
          page: 1,
          primaryRole: 'DESIGN',
          activityStatus: 'LOOKING_FOR_TEAM',
          grades: [3, 4],
          departments: ['컴퓨터과학부'],
          keyword: 'React',
        },
        signal,
      ),
    ).resolves.toMatchObject({ profiles: [], page: 1, hasNext: false });

    expect(mockedGet).toHaveBeenCalledWith('/api/profile', {
      params: {
        page: 1,
        size: PUBLIC_PROFILE_PAGE_SIZE,
        primaryRole: 'DESIGN',
        activityStatus: 'LOOKING_FOR_TEAM',
        grade: [3, 4],
        department: ['컴퓨터과학부'],
        keyword: 'React',
      },
      paramsSerializer: { indexes: null },
      signal,
    });
  });

  it('omits empty multi-value filters', async () => {
    mockedGet.mockResolvedValue({
      data: { profiles: [], page: 0, size: 20, totalElements: 0, totalPages: 0, hasNext: false },
    });

    await getPublicProfiles({ grades: [], departments: [] });

    expect(mockedGet.mock.calls[0][1].params).toEqual({
      page: 0,
      size: PUBLIC_PROFILE_PAGE_SIZE,
      grade: undefined,
      department: undefined,
    });
  });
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

describe('reportProfile', () => {
  it('sends the report and returns the received report', async () => {
    const report = { id: 1, status: 'PENDING', createdAt: '2026-12-26T10:00:00' };
    mockedPost.mockResolvedValue({ data: report });
    const request = { reason: 'SPAM_ADVERTISING' as const, description: null };

    await expect(reportProfile(7, request)).resolves.toEqual(report);
    expect(mockedPost).toHaveBeenCalledWith('/api/profile/7/reports', request);
  });
});

describe('차단한 사용자', () => {
  it('목록을 페이지로 조회하고, users가 없으면 빈 목록으로 바꿔요', async () => {
    const signal = new AbortController().signal;
    mockedGet.mockResolvedValue({ data: { users: null, page: 1, hasNext: false } });

    await expect(getBlockedUsers(1, signal)).resolves.toEqual({
      users: [],
      page: 1,
      hasNext: false,
    });
    expect(mockedGet).toHaveBeenCalledWith('/api/users/me/blocks', { params: { page: 1 }, signal });
  });

  it('차단을 해제해요', async () => {
    mockedDelete.mockResolvedValue({ data: { userId: 7, blocked: false } });

    await expect(unblockUser(7)).resolves.toEqual({ userId: 7, blocked: false });
    expect(mockedDelete).toHaveBeenCalledWith('/api/users/7/block');
  });
});
