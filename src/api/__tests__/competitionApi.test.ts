import { apiClient } from '../client';
import { COMPETITION_PAGE_SIZE, getCompetitions, toContest } from '../competitionApi';

jest.mock('../client', () => ({
  apiClient: { get: jest.fn() },
}));

const competition = {
  id: 31,
  title: '데이터 활용 공모전',
  activityType: 'CONTEST' as const,
  category: 'AI_DATA' as const,
  hostOrganization: '서울특별시',
  applicationStartAt: '2026-09-15T00:00:00Z',
  applicationEndAt: '2026-10-06T14:59:59Z',
  recruitmentStatus: 'OPEN' as const,
  viewCount: 42,
  scrapCount: 8,
  teamCount: 2,
};

describe('competition API', () => {
  beforeEach(() => jest.clearAllMocks());

  it('maps a server competition to the list card model', () => {
    expect(toContest(competition)).toEqual({
      id: '31',
      title: '데이터 활용 공모전',
      activityType: 'CONTEST',
      category: 'AI_DATA',
      org: '서울특별시',
      activityFrom: '2026-09-15',
      activityTo: '2026-10-06',
      deadline: '2026-10-06',
      status: 'OPEN',
      views: 42,
      scraps: 8,
      teamCount: 2,
    });
  });

  it('maps missing application dates without failing the whole list', () => {
    expect(
      toContest({
        ...competition,
        applicationStartAt: null,
        applicationEndAt: null,
      }),
    ).toMatchObject({
      deadline: null,
      activityFrom: null,
      activityTo: null,
    });
  });

  it('maps UTC application dates to the local (KST) calendar day', () => {
    expect(
      toContest({
        ...competition,
        applicationStartAt: '2026-09-14T15:00:00Z',
        applicationEndAt: '2026-10-06T21:00:00Z',
      }),
    ).toMatchObject({
      activityFrom: '2026-09-15',
      activityTo: '2026-10-07',
      deadline: '2026-10-07',
    });
  });

  it('requests a page and returns pagination metadata', async () => {
    const signal = new AbortController().signal;
    jest.mocked(apiClient.get).mockResolvedValue({
      data: {
        competitions: [competition],
        page: 1,
        size: 20,
        totalElements: 21,
        totalPages: 2,
        hasNext: false,
      },
    });

    await expect(getCompetitions({ page: 1, signal })).resolves.toEqual({
      contests: [toContest(competition)],
      page: 1,
      totalElements: 21,
      totalPages: 2,
      hasNext: false,
    });
    expect(apiClient.get).toHaveBeenCalledWith('/api/competitions', {
      params: { page: 1, size: COMPETITION_PAGE_SIZE },
      signal,
    });
  });
});
