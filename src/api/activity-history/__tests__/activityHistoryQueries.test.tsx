import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { profileKeys } from '../../profile/profileQueries';
import type { ActivityHistory } from '../../profile/types';
import {
  createActivityHistory,
  deleteActivityHistory,
  getMyActivityHistories,
  updateActivityHistory,
} from '../activityHistoryApi';
import {
  activityHistoryKeys,
  useCreateActivityHistory,
  useDeleteActivityHistory,
  useMyActivityHistories,
  useUpdateActivityHistory,
} from '../activityHistoryQueries';
import type { ActivityHistoryRequest } from '../types';

jest.mock('../activityHistoryApi', () => ({
  createActivityHistory: jest.fn(),
  deleteActivityHistory: jest.fn(),
  getMyActivityHistories: jest.fn(),
  updateActivityHistory: jest.fn(),
}));

const mockedCreate = createActivityHistory as jest.Mock;
const mockedDelete = deleteActivityHistory as jest.Mock;
const mockedGet = getMyActivityHistories as jest.Mock;
const mockedUpdate = updateActivityHistory as jest.Mock;

const award: ActivityHistory = {
  id: 1,
  category: 'AWARD',
  categoryName: '수상',
  title: '데이터 공모전 우수상',
  organization: '서울특별시',
  startMonth: '2025-03',
  endMonth: '2025-03',
};
const club: ActivityHistory = {
  id: 2,
  category: 'CLUB',
  categoryName: '동아리',
  title: 'ALOC',
  organization: '학교',
  startMonth: '2024-03',
  endMonth: '2025-02',
};
const request: ActivityHistoryRequest = {
  category: 'INTERNSHIP',
  title: '프론트엔드 인턴',
  organization: '기웃',
  startMonth: '2025-07',
  endMonth: '2025-08',
};

const queryClients: QueryClient[] = [];

function createWrapper() {
  // 테스트에서는 실패해도 다시 시도하지 않아요
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  queryClients.push(queryClient);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

// 끝난 뒤 새로 받도록 표시됐는지 봐요
const isInvalidated = (queryClient: QueryClient, key: readonly unknown[]) =>
  queryClient.getQueryState(key)?.isInvalidated;

beforeEach(() => {
  jest.clearAllMocks();
  // 새로 받을 때도 같은 목록을 돌려줘요
  mockedGet.mockResolvedValue([award, club]);
});

afterEach(() => {
  queryClients.splice(0).forEach((queryClient) => queryClient.clear());
});

describe('useMyActivityHistories', () => {
  it('loads my activity histories', async () => {
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useMyActivityHistories(), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual([award, club]));
  });

  it('reports a failed request', async () => {
    mockedGet.mockRejectedValue(new Error('network'));
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useMyActivityHistories(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('activity history changes', () => {
  function setup() {
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(activityHistoryKeys.mine(), [award, club]);
    queryClient.setQueryData(profileKeys.me(), {});
    // 새로 받는 요청이 끝나지 않게 해서, 바로 바꾼 값을 볼 수 있게 해요
    mockedGet.mockReturnValue(new Promise(() => undefined));
    return { queryClient, wrapper };
  }

  it('adds the created one to the list right away', async () => {
    const created = { ...request, id: 3, categoryName: '인턴' };
    mockedCreate.mockResolvedValue(created);
    const { queryClient, wrapper } = setup();
    const { result } = await renderHook(() => useCreateActivityHistory(), { wrapper });

    await act(() => result.current.mutateAsync(request));

    expect(mockedCreate).toHaveBeenCalledWith(request);
    expect(queryClient.getQueryData(activityHistoryKeys.mine())).toEqual([award, club, created]);
    expect(isInvalidated(queryClient, activityHistoryKeys.mine())).toBe(true);
    expect(isInvalidated(queryClient, profileKeys.me())).toBe(true);
  });

  it('replaces the updated one right away', async () => {
    const updated = { ...award, title: '데이터 공모전 대상' };
    mockedUpdate.mockResolvedValue(updated);
    const { queryClient, wrapper } = setup();
    const { result } = await renderHook(() => useUpdateActivityHistory(), { wrapper });

    await act(() => result.current.mutateAsync({ activityHistoryId: 1, request }));

    expect(mockedUpdate).toHaveBeenCalledWith(1, request);
    expect(queryClient.getQueryData(activityHistoryKeys.mine())).toEqual([updated, club]);
    expect(isInvalidated(queryClient, activityHistoryKeys.mine())).toBe(true);
  });

  it('removes the deleted one right away', async () => {
    mockedDelete.mockResolvedValue(undefined);
    const { queryClient, wrapper } = setup();
    const { result } = await renderHook(() => useDeleteActivityHistory(), { wrapper });

    await act(() => result.current.mutateAsync(1));

    expect(mockedDelete).toHaveBeenCalledWith(1);
    expect(queryClient.getQueryData(activityHistoryKeys.mine())).toEqual([club]);
    expect(isInvalidated(queryClient, profileKeys.me())).toBe(true);
  });

  it('keeps the list and refreshes it when a change fails', async () => {
    mockedDelete.mockRejectedValue(new Error('network'));
    const { queryClient, wrapper } = setup();
    const { result } = await renderHook(() => useDeleteActivityHistory(), { wrapper });

    await act(() => expect(result.current.mutateAsync(1)).rejects.toThrow('network'));

    expect(queryClient.getQueryData(activityHistoryKeys.mine())).toEqual([award, club]);
    expect(isInvalidated(queryClient, activityHistoryKeys.mine())).toBe(true);
  });
});
