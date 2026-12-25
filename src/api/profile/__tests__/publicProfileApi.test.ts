import { apiClient } from '../../client';
import { getPublicProfiles, PUBLIC_PROFILE_PAGE_SIZE } from '../publicProfileApi';

jest.mock('../../client', () => ({
  apiClient: { get: jest.fn() },
}));

const mockedGet = apiClient.get as jest.Mock;

describe('public profile API', () => {
  beforeEach(() => jest.clearAllMocks());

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
