import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { PortfolioItem } from '../../profile/types';
import { profileKeys } from '../../profile/profileQueries';
import {
  createPortfolioItem,
  deletePortfolioItem,
  getMyPortfolioItem,
  getMyPortfolioItems,
  setRepresentativePortfolio,
  updatePortfolioItem,
  updatePortfolioShowcase,
} from '../portfolioApi';
import {
  portfolioKeys,
  PortfolioOrderError,
  RepresentativeSaveError,
  useCreatePortfolioItem,
  useDeletePortfolioItem,
  useMyPortfolioItem,
  useMyPortfolioItems,
  useSavePortfolioShowcase,
  useUpdatePortfolioItem,
} from '../portfolioQueries';

jest.mock('../portfolioApi', () => ({
  createPortfolioItem: jest.fn(),
  deletePortfolioItem: jest.fn(),
  getMyPortfolioItem: jest.fn(),
  updatePortfolioItem: jest.fn(),
  getMyPortfolioItems: jest.fn(),
  updatePortfolioShowcase: jest.fn(),
  setRepresentativePortfolio: jest.fn(),
}));

const mockedCreatePortfolioItem = createPortfolioItem as jest.Mock;
const mockedDeletePortfolioItem = deletePortfolioItem as jest.Mock;
const mockedGetMyPortfolioItem = getMyPortfolioItem as jest.Mock;
const mockedUpdatePortfolioItem = updatePortfolioItem as jest.Mock;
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

describe('useCreatePortfolioItem', () => {
  const request = {
    imageUrls: [],
    title: '기웃',
    caption: '팀 매칭 앱',
    projectStartDate: '2026-03-01',
    projectEndDate: null,
    teamSize: 4,
    roles: ['FRONTEND_DEVELOPER'],
    markdownContent: '팀 매칭 앱',
    skillTagIds: [],
    links: [],
  };
  // 서버는 새 항목을 공개 1번으로 만들어요
  const created: PortfolioItem = { ...item, id: 99, showcaseOrder: 1, representative: false };

  // 공개 중인 항목 count개. 서버는 최신 등록순으로 줘서 공개 순서와 다를 수 있어요
  // representativeId: 대표인 항목 (없으면 null)
  const showcaseOf = (count: number, representativeId: number | null): PortfolioItem[] =>
    Array.from({ length: count }, (_, index) => ({
      ...item,
      id: index + 1,
      showcaseOrder: count - index,
      representative: index + 1 === representativeId,
    }));

  async function create() {
    const { queryClient, wrapper } = createWrapper();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    const { result } = await renderHook(() => useCreatePortfolioItem(), { wrapper });
    let value: unknown;
    let error: unknown;
    await act(async () => {
      await result.current.mutateAsync(request).then(
        (v) => {
          value = v;
        },
        (e: unknown) => {
          error = e;
        },
      );
    });
    return { value, error, invalidate };
  }

  beforeEach(() => {
    mockedCreatePortfolioItem.mockResolvedValue(created);
    mockedUpdatePortfolioShowcase.mockImplementation(async () => ({
      portfolioItems: [],
      representativePortfolioItemId: 3,
    }));
  });

  it('puts the new item right below the representative', async () => {
    // 공개 순서: 3(대표), 2, 1
    mockedGetMyPortfolioItems.mockResolvedValue(showcaseOf(3, 3));

    const { value, error } = await create();

    expect(error).toBeUndefined();
    expect(mockedCreatePortfolioItem).toHaveBeenCalledWith(request);
    expect(mockedCreatePortfolioItem.mock.invocationCallOrder[0]).toBeLessThan(
      mockedUpdatePortfolioShowcase.mock.invocationCallOrder[0],
    );
    expect(mockedUpdatePortfolioShowcase).toHaveBeenCalledWith([3, 99, 2, 1]);
    // 대표가 그대로라서 다시 지정하지 않아요
    expect(mockedSetRepresentativePortfolio).not.toHaveBeenCalled();
    expect(value).toEqual(created);
  });

  it('leaves the server order when there is no representative', async () => {
    mockedGetMyPortfolioItems.mockResolvedValue(showcaseOf(3, null));

    const { error } = await create();

    expect(error).toBeUndefined();
    expect(mockedUpdatePortfolioShowcase).not.toHaveBeenCalled();
  });

  it('leaves the server order when the representative is archived', async () => {
    mockedGetMyPortfolioItems.mockResolvedValue([
      ...showcaseOf(2, null),
      { ...item, id: 7, showcaseOrder: null, representative: true },
    ]);

    await create();

    expect(mockedUpdatePortfolioShowcase).not.toHaveBeenCalled();
  });

  it('sets the representative again when the server pushed it out', async () => {
    // 공개 6개 중 마지막(1번 항목)이 대표. 서버가 새 항목을 넣으며 밀어내서 대표가 풀렸어요
    mockedGetMyPortfolioItems.mockResolvedValue(showcaseOf(6, 1));
    mockedUpdatePortfolioShowcase.mockResolvedValue({
      portfolioItems: [],
      representativePortfolioItemId: null,
    });
    mockedSetRepresentativePortfolio.mockResolvedValue({
      portfolioItemId: 1,
      representative: true,
    });

    const { error } = await create();

    expect(error).toBeUndefined();
    expect(mockedUpdatePortfolioShowcase).toHaveBeenCalledWith([6, 5, 4, 3, 1, 99]);
    expect(mockedSetRepresentativePortfolio).toHaveBeenCalledWith(1);
  });

  it('tells apart a created item whose order could not be adjusted', async () => {
    mockedGetMyPortfolioItems.mockResolvedValue(showcaseOf(3, 3));
    const cause = new Error('500');
    mockedUpdatePortfolioShowcase.mockRejectedValue(cause);

    const { error } = await create();

    expect(error).toBeInstanceOf(PortfolioOrderError);
    expect(error).toMatchObject({ createdItem: created, cause });
  });

  it('does not create anything when the current showcase cannot be loaded', async () => {
    mockedGetMyPortfolioItems.mockRejectedValue(new Error('network'));

    const { error } = await create();

    expect(error).toEqual(new Error('network'));
    expect(mockedCreatePortfolioItem).not.toHaveBeenCalled();
  });

  it('passes a failed create through without touching the showcase', async () => {
    mockedGetMyPortfolioItems.mockResolvedValue(showcaseOf(3, 3));
    mockedCreatePortfolioItem.mockRejectedValue(new Error('400'));

    const { error } = await create();

    expect(error).toEqual(new Error('400'));
    expect(mockedUpdatePortfolioShowcase).not.toHaveBeenCalled();
  });

  it.each([
    ['after creating', () => mockedCreatePortfolioItem.mockResolvedValue(created)],
    ['after a failed create', () => mockedCreatePortfolioItem.mockRejectedValue(new Error('400'))],
  ])('marks my portfolio and my profile to be loaded again %s', async (_, arrange) => {
    mockedGetMyPortfolioItems.mockResolvedValue(showcaseOf(1, null));
    arrange();

    const { invalidate } = await create();

    expect(invalidate).toHaveBeenCalledWith({ queryKey: portfolioKeys.mine() });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.me() });
  });
});

describe('useMyPortfolioItem', () => {
  it('loads one of my portfolio items', async () => {
    mockedGetMyPortfolioItem.mockResolvedValue(item);
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useMyPortfolioItem(1), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(item));
    expect(mockedGetMyPortfolioItem).toHaveBeenCalledWith(1);
  });
});

describe('useUpdatePortfolioItem / useDeletePortfolioItem', () => {
  const stored: PortfolioItem[] = [
    { ...item, id: 1, title: 'A' },
    { ...item, id: 2, title: 'B' },
  ];
  const request = {
    imageUrls: [],
    title: 'A2',
    caption: '설명',
    projectStartDate: null,
    projectEndDate: null,
    teamSize: 1,
    roles: ['FRONTEND_DEVELOPER'],
    markdownContent: '설명',
    skillTagIds: [],
    links: [],
  };

  // 새로 받는 건 끝나지 않게 둬서, 바로 바뀐 저장소 값만 봐요
  beforeEach(() => {
    mockedGetMyPortfolioItems.mockReturnValue(new Promise(() => {}));
  });

  it('shows the updated item right away in the stored list and item', async () => {
    const updated = { ...item, id: 1, title: 'A2' };
    mockedUpdatePortfolioItem.mockResolvedValue(updated);
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(portfolioKeys.mine(), stored);
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    const { result } = await renderHook(() => useUpdatePortfolioItem(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ portfolioItemId: 1, request });
    });

    expect(mockedUpdatePortfolioItem).toHaveBeenCalledWith(1, request);
    expect(
      queryClient.getQueryData<PortfolioItem[]>(portfolioKeys.mine())?.map(({ title }) => title),
    ).toEqual(['A2', 'B']);
    expect(queryClient.getQueryData(portfolioKeys.mineItem(1))).toEqual(updated);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: portfolioKeys.mine() });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.me() });
  });

  it('keeps the stored list when the update fails, and loads it again', async () => {
    mockedUpdatePortfolioItem.mockRejectedValue(new Error('400'));
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(portfolioKeys.mine(), stored);
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    const { result } = await renderHook(() => useUpdatePortfolioItem(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ portfolioItemId: 1, request }).catch(() => {});
    });

    expect(queryClient.getQueryData(portfolioKeys.mine())).toEqual(stored);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: portfolioKeys.mine() });
  });

  it('removes the deleted item right away and only reloads the list', async () => {
    mockedDeletePortfolioItem.mockResolvedValue(undefined);
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(portfolioKeys.mine(), stored);
    queryClient.setQueryData(portfolioKeys.mineItem(1), stored[0]);
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    const { result } = await renderHook(() => useDeletePortfolioItem(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync(1);
    });

    expect(mockedDeletePortfolioItem).toHaveBeenCalledWith(1);
    expect(
      queryClient.getQueryData<PortfolioItem[]>(portfolioKeys.mine())?.map(({ id }) => id),
    ).toEqual([2]);
    expect(queryClient.getQueryData(portfolioKeys.mineItem(1))).toBeUndefined();
    // 지운 항목의 단건은 다시 받지 않아요 (404)
    expect(invalidate).toHaveBeenCalledWith({ queryKey: portfolioKeys.mine(), exact: true });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.me() });
  });

  it('keeps the item when the delete fails', async () => {
    mockedDeletePortfolioItem.mockRejectedValue(new Error('500'));
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(portfolioKeys.mine(), stored);
    const { result } = await renderHook(() => useDeletePortfolioItem(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync(1).catch(() => {});
    });

    expect(queryClient.getQueryData(portfolioKeys.mine())).toEqual(stored);
  });
});
