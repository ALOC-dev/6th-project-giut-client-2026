import { AxiosError, AxiosHeaders } from 'axios';

import { apiClient } from '../client';
import {
  COMPETITION_PAGE_SIZE,
  getClosingSoonCompetitions,
  getCompetitionDetail,
  getCompetitionSchedule,
  getCompetitions,
  getMyCompetitionScraps,
  getRecommendedCompetitions,
  getTopCompetitions,
  setCompetitionScrap,
  toContest,
  toContestDetail,
} from '../competitionApi';
import { subscribeCompetitionChange } from '../competitionEvents';
import { subscribeScrapChange } from '../scrapEvents';

jest.mock('../client', () => ({
  apiClient: { get: jest.fn(), post: jest.fn(), delete: jest.fn() },
}));

const competition = {
  id: 31,
  title: '데이터 활용 공모전',
  activityType: 'COMPETITION' as const,
  category: 'AI_DATA' as const,
  hostOrganization: '서울특별시',
  applicationStartAt: '2026-09-15T00:00:00Z',
  applicationEndAt: '2026-10-06T14:59:59Z',
  recruitmentStatus: 'OPEN' as const,
  viewCount: 42,
  scrapCount: 8,
  scrapped: false,
  teamCount: 2,
  participationType: null,
};

describe('competition API', () => {
  beforeEach(() => jest.clearAllMocks());

  it('maps a server competition to the list card model', () => {
    expect(toContest(competition)).toEqual({
      id: '31',
      title: '데이터 활용 공모전',
      activityType: 'COMPETITION',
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

  it('maps UTC application dates to the KST calendar day', () => {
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

  it('uses the KST calendar day regardless of the device time zone', () => {
    const originalTimeZone = process.env.TZ;
    process.env.TZ = 'America/Los_Angeles';

    try {
      expect(
        toContest({
          ...competition,
          applicationStartAt: '2026-10-06T14:59:59Z',
          applicationEndAt: '2026-10-06T15:00:00Z',
        }),
      ).toMatchObject({ activityFrom: '2026-10-06', activityTo: '2026-10-07' });
    } finally {
      process.env.TZ = originalTimeZone;
    }
  });

  it('adds a scrap with POST and returns the server state', async () => {
    jest.mocked(apiClient.post).mockResolvedValue({ data: { competitionId: 31, scrapped: true } });

    await expect(setCompetitionScrap('31', true)).resolves.toBe(true);
    expect(apiClient.post).toHaveBeenCalledWith('/api/competitions/31/scrap');
    expect(apiClient.delete).not.toHaveBeenCalled();
  });

  it('removes a scrap with DELETE and returns the server state', async () => {
    jest
      .mocked(apiClient.delete)
      .mockResolvedValue({ data: { competitionId: 31, scrapped: false } });

    await expect(setCompetitionScrap('31', false)).resolves.toBe(false);
    expect(apiClient.delete).toHaveBeenCalledWith('/api/competitions/31/scrap');
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('notifies subscribers with the server scrap state only after success', async () => {
    const listener = jest.fn();
    const unsubscribe = subscribeCompetitionChange(listener);
    jest
      .mocked(apiClient.post)
      .mockResolvedValueOnce({ data: { competitionId: 31, scrapped: true } });
    jest.mocked(apiClient.post).mockRejectedValueOnce(new Error('network'));

    await setCompetitionScrap('31', true);
    await expect(setCompetitionScrap('32', true)).rejects.toThrow('network');
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith('31', { scrapped: true });
  });

  it('tells the scrap lists only when a scrap request succeeds', async () => {
    const listener = jest.fn();
    const unsubscribe = subscribeScrapChange(listener);
    jest
      .mocked(apiClient.delete)
      .mockResolvedValueOnce({ data: { competitionId: 31, scrapped: false } });
    jest.mocked(apiClient.delete).mockRejectedValueOnce(new Error('network'));

    await setCompetitionScrap('31', false);
    await expect(setCompetitionScrap('32', false)).rejects.toThrow('network');
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith('competition');
  });

  it('requests a page and returns pagination metadata', async () => {
    const signal = new AbortController().signal;
    jest.mocked(apiClient.get).mockResolvedValue({
      data: {
        competitions: [competition, { ...competition, id: 32, scrapped: true }],
        page: 1,
        size: 20,
        totalElements: 21,
        totalPages: 2,
        hasNext: false,
      },
    });

    await expect(getCompetitions({ page: 1, signal })).resolves.toEqual({
      contests: [toContest(competition), toContest({ ...competition, id: 32 })],
      scrappedIds: ['32'],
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

  it('sends the period and participation filters to the server', async () => {
    jest.mocked(apiClient.get).mockResolvedValue({
      data: {
        competitions: [],
        page: 0,
        size: 20,
        totalElements: 0,
        totalPages: 0,
        hasNext: false,
      },
    });

    await getCompetitions({ from: '2026-12-01', to: '2027-01-31', participation: 'TEAM' });

    expect(apiClient.get).toHaveBeenCalledWith('/api/competitions', {
      params: {
        page: 0,
        size: COMPETITION_PAGE_SIZE,
        from: '2026-12-01',
        to: '2027-01-31',
        participation: 'TEAM',
      },
      signal: undefined,
    });
  });

  describe('competition detail', () => {
    const detail = {
      ...competition,
      scrapped: true,
      participationType: 'BOTH' as const,
      targetParticipants: ' 전국 대학생 ',
      summary: '공공 데이터 활용 아이디어 공모전',
      prizeInfo: '대상 300만 원',
      urls: [
        { id: 1, type: 'OFFICIAL' as const, url: 'https://official.example.com', primary: false },
        {
          id: 2,
          type: 'RECRUITMENT' as const,
          url: 'https://www.recruit.example.com/apply?id=1',
          primary: true,
        },
      ],
    };

    it('maps the detail response to the detail screen model', () => {
      expect(toContestDetail(detail)).toEqual({
        contest: {
          ...toContest(detail),
          applyFrom: '2026-09-15',
          participationType: 'both',
          targets: ['전국 대학생'],
          benefit: '대상 300만 원',
          sourceUrl: 'https://www.recruit.example.com/apply?id=1',
          sourceName: 'recruit.example.com',
          description: '공공 데이터 활용 아이디어 공모전',
        },
        scrapped: true,
      });
    });

    it.each([
      ['UNIV_ONLY', ['대학생']],
      ['ALL', ['대학생', '일반인']],
      ['NONE', ['대학생 참여 불가']],
    ])('shows the target code %s in Korean', (targetParticipants, targets) => {
      expect(toContestDetail({ ...detail, targetParticipants }).contest.targets).toEqual(targets);
    });

    it('falls back by url type when no url is primary', () => {
      const { contest } = toContestDetail({
        ...detail,
        urls: [
          { id: 3, type: 'SOURCE_ORIGINAL', url: 'https://source.example.com', primary: false },
          { id: 1, type: 'OFFICIAL', url: 'https://official.example.com', primary: false },
        ],
      });

      expect(contest.sourceUrl).toBe('https://official.example.com');
    });

    it('leaves optional details empty when the server omits them', () => {
      const { contest } = toContestDetail({
        ...detail,
        applicationStartAt: null,
        participationType: null,
        targetParticipants: null,
        summary: null,
        prizeInfo: null,
        urls: null,
      });

      expect(contest).toMatchObject({
        applyFrom: undefined,
        targets: [],
        benefit: '',
        sourceUrl: '',
        sourceName: '',
        description: '',
      });
      expect(contest.participationType).toBeUndefined();
    });

    it('requests the detail by id', async () => {
      const signal = new AbortController().signal;
      jest.mocked(apiClient.get).mockResolvedValue({ data: detail });

      await expect(getCompetitionDetail('31', signal)).resolves.toEqual(toContestDetail(detail));
      expect(apiClient.get).toHaveBeenCalledWith('/api/competitions/31', { signal });
    });

    it('notifies subscribers with the latest view and scrap counts', async () => {
      const listener = jest.fn();
      const unsubscribe = subscribeCompetitionChange(listener);
      jest.mocked(apiClient.get).mockResolvedValue({ data: detail });

      const { contest, scrapped } = await getCompetitionDetail('31');
      unsubscribe();

      expect(listener).toHaveBeenCalledWith('31', {
        scrapped,
        views: contest.views,
        scraps: contest.scraps,
      });
    });
  });

  it('loads closing-soon competitions page by page', async () => {
    const signal = new AbortController().signal;
    jest.mocked(apiClient.get).mockResolvedValue({
      data: {
        competitions: [competition, { ...competition, id: 32, scrapped: true }],
        page: 0,
        size: 5,
        totalElements: 7,
        totalPages: 2,
        hasNext: true,
      },
    });

    await expect(getClosingSoonCompetitions({ size: 5, signal })).resolves.toEqual({
      contests: [toContest(competition), toContest({ ...competition, id: 32 })],
      scrappedIds: ['32'],
      page: 0,
      totalElements: 7,
      totalPages: 2,
      hasNext: true,
    });
    expect(apiClient.get).toHaveBeenCalledWith('/api/competitions/closing-soon', {
      params: { page: 0, size: 5 },
      signal,
    });
  });

  it('loads the top five competitions', async () => {
    jest.mocked(apiClient.get).mockResolvedValue({ data: [competition] });

    await expect(getTopCompetitions()).resolves.toEqual([toContest(competition)]);
    expect(apiClient.get).toHaveBeenCalledWith('/api/competitions/top5', { signal: undefined });
  });
});

describe('getCompetitionSchedule', () => {
  const notFound = new AxiosError('not found', '404', undefined, undefined, {
    status: 404,
    statusText: '',
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

  it('returns the application end time, its Korean date, and the title', async () => {
    jest.mocked(apiClient.get).mockResolvedValue({
      data: { ...competition, applicationEndAt: '2026-12-31T14:59:59Z' },
    });

    await expect(getCompetitionSchedule(31)).resolves.toEqual({
      competitionId: 31,
      found: true,
      applicationEndAt: '2026-12-31T14:59:59Z',
      // 한국 시간으로 12월 31일 23:59:59
      deadline: '2026-12-31',
      title: competition.title,
    });
    expect(apiClient.get).toHaveBeenCalledWith('/api/competitions/31', { signal: undefined });
  });

  it('reports a competition that no longer exists', async () => {
    jest.mocked(apiClient.get).mockRejectedValue(notFound);

    await expect(getCompetitionSchedule(31)).resolves.toEqual({ competitionId: 31, found: false });
  });

  it('passes other failures on', async () => {
    jest.mocked(apiClient.get).mockRejectedValue(new Error('network'));

    await expect(getCompetitionSchedule(31)).rejects.toThrow('network');
  });
});

describe('getMyCompetitionScraps', () => {
  it('loads my scrapped competitions page by page, 20 at a time by default', async () => {
    const signal = new AbortController().signal;
    jest.mocked(apiClient.get).mockResolvedValue({
      data: {
        competitions: [{ ...competition, scrapped: true }],
        page: 1,
        size: 20,
        totalElements: 21,
        totalPages: 2,
        hasNext: false,
      },
    });

    await expect(getMyCompetitionScraps({ page: 1, signal })).resolves.toEqual({
      contests: [toContest(competition)],
      scrappedIds: [String(competition.id)],
      page: 1,
      totalElements: 21,
      totalPages: 2,
      hasNext: false,
    });
    expect(apiClient.get).toHaveBeenCalledWith('/api/competitions/scraps/me', {
      params: { page: 1, size: 20 },
      signal,
    });
  });
});

describe('getRecommendedCompetitions', () => {
  it('loads recommended competitions page by page, 10 at a time by default', async () => {
    const signal = new AbortController().signal;
    jest.mocked(apiClient.get).mockResolvedValue({
      data: {
        competitions: [competition],
        page: 0,
        size: 10,
        totalElements: 1,
        totalPages: 1,
        hasNext: false,
      },
    });

    await expect(getRecommendedCompetitions({ signal })).resolves.toEqual({
      contests: [toContest(competition)],
      scrappedIds: [],
      page: 0,
      totalElements: 1,
      totalPages: 1,
      hasNext: false,
    });
    expect(apiClient.get).toHaveBeenCalledWith('/api/competitions/recommended', {
      params: { page: 0, size: 10 },
      signal,
    });
  });
});
