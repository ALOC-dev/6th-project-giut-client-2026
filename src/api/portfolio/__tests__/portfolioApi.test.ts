import { apiClient } from '../../client';
import type { PortfolioItem } from '../../profile/types';
import { getMyPortfolioItems } from '../portfolioApi';

jest.mock('../../client', () => ({
  apiClient: { get: jest.fn() },
}));

const mockedGet = apiClient.get as jest.Mock;

const item: PortfolioItem = {
  id: 1,
  imageUrl: null,
  imageUrls: [],
  title: '서울시 데이터 공모전 발표',
  caption: '데이터 분석과 발표를 담당했어요.',
  projectStartDate: '2025-09-01',
  projectEndDate: '2025-12-31',
  teamSize: 5,
  roles: [{ code: 'DATA_ANALYST', name: '데이터 분석' }],
  markdownContent: '',
  skillTags: [{ id: 1, type: 'SKILL', name: 'Python' }],
  links: [],
  showcaseOrder: null,
  representative: false,
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('getMyPortfolioItems', () => {
  it('requests my portfolio list and returns the items', async () => {
    mockedGet.mockResolvedValue({ data: { portfolioItems: [item] } });

    await expect(getMyPortfolioItems()).resolves.toEqual([item]);
    expect(mockedGet).toHaveBeenCalledWith('/api/users/me/portfolio-items');
  });

  it('passes request errors through', async () => {
    const error = new Error('network');
    mockedGet.mockRejectedValue(error);

    await expect(getMyPortfolioItems()).rejects.toBe(error);
  });
});
