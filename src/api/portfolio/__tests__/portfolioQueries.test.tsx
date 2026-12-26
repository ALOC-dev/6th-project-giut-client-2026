import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { PortfolioItem } from '../../profile/types';
import { profileKeys } from '../../profile/profileQueries';
import {
  getMyPortfolioItems,
  setRepresentativePortfolio,
  updatePortfolioShowcase,
} from '../portfolioApi';
import {
  portfolioKeys,
  RepresentativeSaveError,
  useMyPortfolioItems,
  useSavePortfolioShowcase,
} from '../portfolioQueries';

jest.mock('../portfolioApi', () => ({
  getMyPortfolioItems: jest.fn(),
  updatePortfolioShowcase: jest.fn(),
  setRepresentativePortfolio: jest.fn(),
}));

const mockedGetMyPortfolioItems = getMyPortfolioItems as jest.Mock;
const mockedUpdatePortfolioShowcase = updatePortfolioShowcase as jest.Mock;
const mockedSetRepresentativePortfolio = setRepresentativePortfolio as jest.Mock;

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

describe('useSavePortfolioShowcase', () => {
  // 1번이 대표로 공개 중, 2번 공개 중, 3번은 보관함
  const stored: PortfolioItem[] = [
    { ...item, id: 1, showcaseOrder: 1, representative: true },
    { ...item, id: 2, showcaseOrder: 2, representative: false },
    { ...item, id: 3, showcaseOrder: null, representative: false },
  ];

  const summarize = (items: PortfolioItem[] | undefined) =>
    items?.map(({ id, showcaseOrder, representative }) => ({ id, showcaseOrder, representative }));

  async function save(
    queryClient: QueryClient,
    wrapper: ({ children }: { children: ReactNode }) => ReactNode,
    change: { showcaseIds: number[]; representativeId: number | null },
  ) {
    const { result } = await renderHook(() => useSavePortfolioShowcase(), { wrapper });
    let error: unknown;
    await act(async () => {
      await result.current.mutateAsync(change).catch((e: unknown) => {
        error = e;
      });
    });
    return { error, items: queryClient.getQueryData<PortfolioItem[]>(portfolioKeys.mine()) };
  }

  it('saves the showcase, then the new representative, and shows it right away', async () => {
    mockedUpdatePortfolioShowcase.mockResolvedValue({
      portfolioItems: [],
      representativePortfolioItemId: 1,
    });
    mockedSetRepresentativePortfolio.mockResolvedValue({
      portfolioItemId: 3,
      representative: true,
    });
    mockedGetMyPortfolioItems.mockReturnValue(new Promise(() => {})); // 새로 받는 건 끝나지 않게 둬요
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(portfolioKeys.mine(), stored);

    const { error, items } = await save(queryClient, wrapper, {
      showcaseIds: [2, 3],
      representativeId: 3,
    });

    expect(error).toBeUndefined();
    expect(mockedUpdatePortfolioShowcase).toHaveBeenCalledWith([2, 3]);
    expect(mockedSetRepresentativePortfolio).toHaveBeenCalledWith(3);
    expect(summarize(items)).toEqual([
      { id: 1, showcaseOrder: null, representative: false },
      { id: 2, showcaseOrder: 1, representative: false },
      { id: 3, showcaseOrder: 2, representative: true },
    ]);
  });

  it('does not set the representative again when it did not change', async () => {
    mockedUpdatePortfolioShowcase.mockResolvedValue({
      portfolioItems: [],
      representativePortfolioItemId: 1,
    });
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(portfolioKeys.mine(), stored);

    await save(queryClient, wrapper, { showcaseIds: [1, 2, 3], representativeId: 1 });

    expect(mockedSetRepresentativePortfolio).not.toHaveBeenCalled();
  });

  it('follows the representative the server keeps when none is chosen', async () => {
    mockedUpdatePortfolioShowcase.mockResolvedValue({
      portfolioItems: [],
      representativePortfolioItemId: null,
    });
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(portfolioKeys.mine(), stored);

    const { items } = await save(queryClient, wrapper, {
      showcaseIds: [2],
      representativeId: null,
    });

    expect(mockedSetRepresentativePortfolio).not.toHaveBeenCalled();
    expect(items?.every((it) => !it.representative)).toBe(true);
  });

  it('marks my portfolio and my profile to be loaded again after saving', async () => {
    mockedUpdatePortfolioShowcase.mockResolvedValue({
      portfolioItems: [],
      representativePortfolioItemId: 1,
    });
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(portfolioKeys.mine(), stored);
    queryClient.setQueryData(profileKeys.me(), {});

    await save(queryClient, wrapper, { showcaseIds: [1], representativeId: 1 });

    expect(queryClient.getQueryState(portfolioKeys.mine())?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(profileKeys.me())?.isInvalidated).toBe(true);
  });

  it('tells apart a failed representative after the showcase was saved, and reloads', async () => {
    mockedUpdatePortfolioShowcase.mockResolvedValue({
      portfolioItems: [],
      representativePortfolioItemId: 1,
    });
    mockedSetRepresentativePortfolio.mockRejectedValue(new Error('server'));
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(portfolioKeys.mine(), stored);

    const { error } = await save(queryClient, wrapper, {
      showcaseIds: [2, 3],
      representativeId: 3,
    });

    expect(error).toBeInstanceOf(RepresentativeSaveError);
    // 공개 목록은 저장됐을 수 있어서 서버 값을 새로 받아요
    expect(queryClient.getQueryState(portfolioKeys.mine())?.isInvalidated).toBe(true);
  });

  it('passes a failed showcase save through without setting the representative', async () => {
    const failure = new Error('400');
    mockedUpdatePortfolioShowcase.mockRejectedValue(failure);
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(portfolioKeys.mine(), stored);

    const { error, items } = await save(queryClient, wrapper, {
      showcaseIds: [2, 3],
      representativeId: 3,
    });

    expect(error).toBe(failure);
    expect(mockedSetRepresentativePortfolio).not.toHaveBeenCalled();
    expect(items).toEqual(stored);
  });
});
