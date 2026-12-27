import { apiClient } from '../../client';
import type { PortfolioItem } from '../../profile/types';
import {
  createPortfolioItem,
  deletePortfolioItem,
  getMyPortfolioItem,
  getMyPortfolioItems,
  setRepresentativePortfolio,
  updatePortfolioItem,
  updatePortfolioShowcase,
} from '../portfolioApi';

jest.mock('../../client', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

const mockedGet = apiClient.get as jest.Mock;
const mockedPost = apiClient.post as jest.Mock;
const mockedPut = apiClient.put as jest.Mock;
const mockedPatch = apiClient.patch as jest.Mock;
const mockedDelete = apiClient.delete as jest.Mock;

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

describe('updatePortfolioShowcase', () => {
  it('sends the ids to show in order and returns the saved showcase', async () => {
    const showcase = { portfolioItems: [item], representativePortfolioItemId: 1 };
    mockedPut.mockResolvedValue({ data: showcase });

    await expect(updatePortfolioShowcase([3, 1])).resolves.toEqual(showcase);
    expect(mockedPut).toHaveBeenCalledWith('/api/users/me/portfolio-items/showcase', {
      portfolioItemIds: [3, 1],
    });
  });
});

describe('setRepresentativePortfolio', () => {
  it('marks the item as representative', async () => {
    mockedPatch.mockResolvedValue({ data: { portfolioItemId: 3, representative: true } });

    await expect(setRepresentativePortfolio(3)).resolves.toEqual({
      portfolioItemId: 3,
      representative: true,
    });
    expect(mockedPatch).toHaveBeenCalledWith('/api/users/me/portfolio-items/3/representative');
  });
});

describe('createPortfolioItem', () => {
  it('sends the new portfolio and returns the created item', async () => {
    const request = {
      imageUrls: ['https://cdn.giut.store/portfolio/a.jpg'],
      title: '기웃',
      caption: '팀 매칭 앱',
      projectStartDate: '2026-03-01',
      projectEndDate: null,
      teamSize: 4,
      roles: ['FRONTEND_DEVELOPER'],
      markdownContent: '팀 매칭 앱',
      skillTagIds: [1],
      links: [],
    };
    mockedPost.mockResolvedValue({ data: item });

    await expect(createPortfolioItem(request)).resolves.toEqual(item);
    expect(mockedPost).toHaveBeenCalledWith('/api/users/me/portfolio-items', request);
  });
});

describe('getMyPortfolioItem', () => {
  it('requests one of my portfolio items', async () => {
    mockedGet.mockResolvedValue({ data: item });

    await expect(getMyPortfolioItem(1)).resolves.toEqual(item);
    expect(mockedGet).toHaveBeenCalledWith('/api/users/me/portfolio-items/1');
  });
});

describe('updatePortfolioItem', () => {
  it('replaces the item and returns the saved one', async () => {
    const request = {
      imageUrls: ['https://cdn.giut.store/portfolio/a.jpg'],
      title: '기웃',
      caption: '팀 매칭 앱',
      projectStartDate: '2026-03-01',
      projectEndDate: '2026-06-30',
      teamSize: 1,
      roles: ['FRONTEND_DEVELOPER'],
      markdownContent: '팀 매칭 앱',
      skillTagIds: [],
      links: [],
    };
    mockedPut.mockResolvedValue({ data: item });

    await expect(updatePortfolioItem(1, request)).resolves.toEqual(item);
    expect(mockedPut).toHaveBeenCalledWith('/api/users/me/portfolio-items/1', request);
  });
});

describe('deletePortfolioItem', () => {
  it('deletes the item', async () => {
    mockedDelete.mockResolvedValue({ status: 204 });

    await expect(deletePortfolioItem(3)).resolves.toBeUndefined();
    expect(mockedDelete).toHaveBeenCalledWith('/api/users/me/portfolio-items/3');
  });
});
