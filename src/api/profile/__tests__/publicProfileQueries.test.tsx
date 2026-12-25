import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { fetchPublicProfile } from '../../profileApi';
import { profileKeys } from '../profileQueries';
import { usePublicProfile } from '../publicProfileQueries';

jest.mock('../../profileApi', () => ({
  fetchPublicProfile: jest.fn(),
}));

const mockedFetchPublicProfile = fetchPublicProfile as jest.Mock;

// 훅은 응답을 그대로 넘기기만 해서, 테스트에는 구분할 수 있는 값만 넣어요
const detail = { nickname: '김기웃' };

const queryClients: QueryClient[] = [];

function createWrapper() {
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

describe('usePublicProfile', () => {
  it('loads the public profile of the given user', async () => {
    mockedFetchPublicProfile.mockResolvedValue(detail);
    const { queryClient, wrapper } = createWrapper();

    const { result } = await renderHook(() => usePublicProfile(7), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(detail));
    expect(mockedFetchPublicProfile).toHaveBeenCalledWith(7);
    expect(queryClient.getQueryData(profileKeys.public(7))).toEqual(detail);
  });

  it('stores each user separately', async () => {
    mockedFetchPublicProfile.mockImplementation(async (userId: number) => ({
      nickname: `user${userId}`,
    }));
    const { queryClient, wrapper } = createWrapper();

    const first = await renderHook(() => usePublicProfile(1), { wrapper });
    const second = await renderHook(() => usePublicProfile(2), { wrapper });

    await waitFor(() => expect(second.result.current.data).toEqual({ nickname: 'user2' }));
    expect(first.result.current.data).toEqual({ nickname: 'user1' });
    expect(queryClient.getQueryData(profileKeys.public(1))).toEqual({ nickname: 'user1' });
  });

  it('reports a failed request', async () => {
    mockedFetchPublicProfile.mockRejectedValue(new Error('not found'));
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => usePublicProfile(7), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
