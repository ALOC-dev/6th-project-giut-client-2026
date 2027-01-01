import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import {
  createMyProfileShareLink,
  createUserProfileShareLink,
  getSharedProfile,
} from '../profileShareApi';
import { useCreateProfileShareLink, useSharedProfile } from '../profileShareQueries';

jest.mock('../profileShareApi', () => ({
  createMyProfileShareLink: jest.fn(),
  createUserProfileShareLink: jest.fn(),
  getSharedProfile: jest.fn(),
  getSharedProfileTarget: jest.fn(),
}));

const mockedCreateMine = createMyProfileShareLink as jest.Mock;
const mockedCreateUser = createUserProfileShareLink as jest.Mock;
const mockedGetShared = getSharedProfile as jest.Mock;

let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

beforeEach(() => {
  jest.clearAllMocks();
  queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
});

afterEach(() => queryClient.clear());

describe('useCreateProfileShareLink', () => {
  it('userId가 없으면 내 링크를 발급해요', async () => {
    mockedCreateMine.mockResolvedValue({ token: 'mine' });
    const { result } = await renderHook(() => useCreateProfileShareLink(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync()).resolves.toEqual({ token: 'mine' });
    });
    expect(mockedCreateUser).not.toHaveBeenCalled();
  });

  it('userId가 있으면 그 사용자의 링크를 발급해요', async () => {
    mockedCreateUser.mockResolvedValue({ token: 'user' });
    const { result } = await renderHook(() => useCreateProfileShareLink(7), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync()).resolves.toEqual({ token: 'user' });
    });
    expect(mockedCreateUser).toHaveBeenCalledWith(7);
    expect(mockedCreateMine).not.toHaveBeenCalled();
  });
});

describe('useSharedProfile', () => {
  it('토큰으로 카드를 불러와요', async () => {
    mockedGetShared.mockResolvedValue({ nickname: '김기웃' });
    const { result } = await renderHook(() => useSharedProfile('abc'), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ nickname: '김기웃' }));
  });

  it('로그인 전이거나 토큰이 없으면 부르지 않아요', async () => {
    await renderHook(() => useSharedProfile('abc', { enabled: false }), { wrapper });
    await renderHook(() => useSharedProfile(''), { wrapper });
    expect(mockedGetShared).not.toHaveBeenCalled();
  });
});
