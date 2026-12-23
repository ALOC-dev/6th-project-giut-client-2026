import { apiClient } from '../../client';
import { getMyProfile, updateMyProfile } from '../profileApi';
import type { MyProfile, UpdateMyProfileRequest } from '../types';

jest.mock('../../client', () => ({
  apiClient: { get: jest.fn(), put: jest.fn() },
}));

const mockedGet = apiClient.get as jest.Mock;
const mockedPut = apiClient.put as jest.Mock;

const myProfile: MyProfile = {
  profileCompleted: false,
  universityVerified: true,
  profile: null,
  summary: {
    portfolioCount: 0,
    showcaseCount: 0,
    myTeamCount: 0,
    scrapCount: 0,
    competitionScrapCount: 0,
    teamScrapCount: 0,
    receivedProposalCount: 0,
    receivedRecommendationCount: 0,
    collaborationCount: 0,
  },
};

const request: UpdateMyProfileRequest = {
  primaryRoles: ['DEVELOPMENT'],
  roles: ['FRONTEND_DEVELOPER'],
  activityStatus: 'LOOKING_FOR_TEAM',
  grade: 3,
  profileImageUrl: null,
  bio: '자기소개',
  searchable: true,
  skillTagIds: [1],
  interestTagIds: [],
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('getMyProfile', () => {
  it('requests my profile and returns the response body as is', async () => {
    mockedGet.mockResolvedValue({ data: myProfile });

    await expect(getMyProfile()).resolves.toEqual(myProfile);
    expect(mockedGet).toHaveBeenCalledWith('/api/userprofile/me/profile');
  });

  it('passes request errors through', async () => {
    const error = new Error('network');
    mockedGet.mockRejectedValue(error);

    await expect(getMyProfile()).rejects.toBe(error);
  });
});

describe('updateMyProfile', () => {
  it('sends the request body and returns the updated profile', async () => {
    mockedPut.mockResolvedValue({ data: myProfile });

    await expect(updateMyProfile(request)).resolves.toEqual(myProfile);
    expect(mockedPut).toHaveBeenCalledWith('/api/userprofile/me/profile', request);
  });
});
