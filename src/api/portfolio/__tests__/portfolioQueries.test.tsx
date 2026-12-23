import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { PortfolioItem } from '../../profile/types';
import { getMyPortfolioItems } from '../portfolioApi';
import { portfolioKeys, useMyPortfolioItems } from '../portfolioQueries';

jest.mock('../portfolioApi', () => ({
  getMyPortfolioItems: jest.fn(),
}));

const mockedGetMyPortfolioItems = getMyPortfolioItems as jest.Mock;

const item: PortfolioItem = {
  id: 1,
  imageUrl: null,
  imageUrls: [],
  title: '서울시 데이터 공모전 발표',
  caption: '',
  projectStartDate: null,
  projectEndDate: null,
  teamSize: null,
  roles: [],
  markdownContent: '',
  skillTags: [],
  links: [],
  showcaseOrder: 1,
  representative: true,
};

const queryClients: QueryClient[] = [];

function createWrapper() {
  // 테스트에서는 실패해도 다시 시도하지 않아요
  // gcTime을 Infinity로 두면 캐시 정리 타이머가 생기지 않아서 Jest가 기다리지 않고 끝나요
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  queryClients.push(queryClient);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  queryClients.splice(0).forEach((queryClient) => queryClient.clear());
});

describe('useMyPortfolioItems', () => {
  it('loads my portfolio items', async () => {
    mockedGetMyPortfolioItems.mockResolvedValue([item]);
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useMyPortfolioItems(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([item]);
  });

  it('shows stored items right away without a loading state', async () => {
    mockedGetMyPortfolioItems.mockResolvedValue([item]);
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(portfolioKeys.mine(), [item]);

    const { result } = await renderHook(() => useMyPortfolioItems(), { wrapper });

    expect(result.current.isPending).toBe(false);
    expect(result.current.data).toEqual([item]);
  });

  it('reports a failed request', async () => {
    mockedGetMyPortfolioItems.mockRejectedValue(new Error('network'));
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useMyPortfolioItems(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
