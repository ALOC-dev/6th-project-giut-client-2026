import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { competitionKeys } from '../../competitionQueries';
import { getMyInterests, updateMyInterests } from '../interestApi';
import { createMyProfile, getMyProfile, updateMyProfile } from '../profileApi';
import {
  profileKeys,
  useCreateMyProfile,
  useMyInterests,
  useMyProfile,
  useUpdateMyInterests,
  useUpdateMyProfile,
} from '../profileQueries';
import type {
  CreateMyProfileRequest,
  MyInterests,
  MyProfile,
  UpdateMyProfileRequest,
} from '../types';

jest.mock('../interestApi', () => ({
  getMyInterests: jest.fn(),
  updateMyInterests: jest.fn(),
}));

jest.mock('../profileApi', () => ({
  createMyProfile: jest.fn(),
  getMyProfile: jest.fn(),
  updateMyProfile: jest.fn(),
}));

const mockedGetMyProfile = getMyProfile as jest.Mock;
const mockedUpdateMyProfile = updateMyProfile as jest.Mock;
const mockedCreateMyProfile = createMyProfile as jest.Mock;

const summary: MyProfile['summary'] = {
  portfolioCount: 0,
  showcaseCount: 0,
  myTeamCount: 0,
  scrapCount: 0,
  competitionScrapCount: 0,
  teamScrapCount: 0,
  receivedProposalCount: 0,
  receivedRecommendationCount: 0,
  collaborationCount: 0,
};

const emptyProfile: MyProfile = {
  profileCompleted: false,
  universityVerified: true,
  profile: null,
  summary,
};

const updatedProfile: MyProfile = { ...emptyProfile, summary: { ...summary, portfolioCount: 1 } };

const request: UpdateMyProfileRequest = {
  primaryRoles: ['DEVELOPMENT'],
  roles: [],
  activityStatus: 'RESTING',
  grade: 2,
  profileImageUrl: null,
  bio: '',
  searchable: true,
  skillTagIds: [],
  interestTagIds: [],
};

const createRequest: CreateMyProfileRequest = {
  nickname: '김기웃',
  department: 'COMPUTER_SCIENCE',
  grade: 3,
  activityStatus: 'LOOKING_FOR_TEAM',
  primaryRoles: ['DEVELOPMENT'],
  roles: ['BACKEND_DEVELOPER'],
  profileImageUrl: null,
  searchable: true,
  skillTagIds: [],
  interestTagIds: [],
  bio: '',
};

function axiosErrorWithStatus(status: number) {
  const config = { headers: new AxiosHeaders() };
  const response: AxiosResponse = { data: null, status, statusText: '', headers: {}, config };
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, null, response);
}

const queryClients: QueryClient[] = [];

function createWrapper() {
  // 테스트에서는 실패해도 다시 시도하지 않아요
  // gcTime을 Infinity로 두면 캐시 정리 타이머가 생기지 않아서 Jest가 기다리지 않고 끝나요
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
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

describe('useMyProfile', () => {
  it('loads my profile', async () => {
    mockedGetMyProfile.mockResolvedValue(emptyProfile);
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useMyProfile(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(emptyProfile);
  });

  it('reports a failed request', async () => {
    mockedGetMyProfile.mockRejectedValue(new Error('network'));
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useMyProfile(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useUpdateMyProfile', () => {
  it('stores the updated profile without fetching again', async () => {
    mockedUpdateMyProfile.mockResolvedValue(updatedProfile);
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.me(), emptyProfile);

    const { result } = await renderHook(() => useUpdateMyProfile(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(request);
    });

    expect(mockedUpdateMyProfile).toHaveBeenCalledWith(request, expect.anything());
    expect(queryClient.getQueryData(profileKeys.me())).toEqual(updatedProfile);
    expect(mockedGetMyProfile).not.toHaveBeenCalled();
  });

  it('does not let an older fetch overwrite the saved profile', async () => {
    // 저장 전에 출발한 조회가 저장보다 늦게 도착하는 상황
    let resolveOldFetch: (profile: MyProfile) => void = () => {};
    mockedGetMyProfile.mockImplementation(
      () => new Promise<MyProfile>((resolve) => (resolveOldFetch = resolve)),
    );
    mockedUpdateMyProfile.mockResolvedValue(updatedProfile);
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.me(), emptyProfile);

    const oldFetch = queryClient
      .fetchQuery({ queryKey: profileKeys.me(), queryFn: getMyProfile })
      .catch(() => {});
    const { result } = await renderHook(() => useUpdateMyProfile(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(request);
    });

    // 늦게 도착한 옛 프로필
    await act(async () => {
      resolveOldFetch(emptyProfile);
      await oldFetch;
    });

    expect(queryClient.getQueryData(profileKeys.me())).toEqual(updatedProfile);
  });

  it('keeps the stored profile when saving fails', async () => {
    mockedUpdateMyProfile.mockRejectedValue(new Error('server'));
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.me(), emptyProfile);

    const { result } = await renderHook(() => useUpdateMyProfile(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync(request)).rejects.toThrow('server');
    });

    expect(queryClient.getQueryData(profileKeys.me())).toEqual(emptyProfile);
  });
});

describe('useCreateMyProfile', () => {
  it('stores the created profile without fetching again', async () => {
    mockedCreateMyProfile.mockResolvedValue(updatedProfile);
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.me(), emptyProfile);

    const { result } = await renderHook(() => useCreateMyProfile(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(createRequest);
    });

    expect(mockedCreateMyProfile).toHaveBeenCalledWith(createRequest);
    expect(queryClient.getQueryData(profileKeys.me())).toEqual(updatedProfile);
    expect(mockedGetMyProfile).not.toHaveBeenCalled();
  });

  it('does not let an older fetch overwrite the created profile', async () => {
    // 만들기 전에 출발한 조회(프로필 없음)가 만들기보다 늦게 도착하는 상황
    let resolveOldFetch: (profile: MyProfile) => void = () => {};
    mockedGetMyProfile.mockImplementation(
      () => new Promise<MyProfile>((resolve) => (resolveOldFetch = resolve)),
    );
    mockedCreateMyProfile.mockResolvedValue(updatedProfile);
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.me(), emptyProfile);

    const oldFetch = queryClient
      .fetchQuery({ queryKey: profileKeys.me(), queryFn: getMyProfile })
      .catch(() => {});
    const { result } = await renderHook(() => useCreateMyProfile(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(createRequest);
    });

    await act(async () => {
      resolveOldFetch(emptyProfile);
      await oldFetch;
    });

    expect(queryClient.getQueryData(profileKeys.me())).toEqual(updatedProfile);
  });

  it('loads the existing profile instead of failing when it already exists', async () => {
    // 첫 요청은 성공했는데 응답을 못 받아서 다시 보낸 상황: 서버는 409를 돌려줘요
    mockedCreateMyProfile.mockRejectedValue(axiosErrorWithStatus(409));
    mockedGetMyProfile.mockResolvedValue(updatedProfile);
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.me(), emptyProfile);

    const { result } = await renderHook(() => useCreateMyProfile(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync(createRequest)).resolves.toEqual(updatedProfile);
    });

    expect(queryClient.getQueryData(profileKeys.me())).toEqual(updatedProfile);
  });

  it('fails on other errors and keeps the stored profile', async () => {
    const error = axiosErrorWithStatus(403);
    mockedCreateMyProfile.mockRejectedValue(error);
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.me(), emptyProfile);

    const { result } = await renderHook(() => useCreateMyProfile(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync(createRequest)).rejects.toBe(error);
    });

    expect(mockedGetMyProfile).not.toHaveBeenCalled();
    expect(queryClient.getQueryData(profileKeys.me())).toEqual(emptyProfile);
  });
});

const interests: MyInterests = {
  maxCount: 3,
  selectedTagIds: [],
  options: [
    { id: 1, type: 'INTEREST', name: '기획/아이디어' },
    { id: 2, type: 'INTEREST', name: 'AI/데이터' },
  ],
};

describe('useMyInterests', () => {
  it('loads my interests', async () => {
    (getMyInterests as jest.Mock).mockResolvedValue(interests);
    const { wrapper } = createWrapper();

    const { result } = await renderHook(() => useMyInterests(), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(interests));
  });
});

describe('useUpdateMyInterests', () => {
  it('stores the saved interests and refreshes my profile and the recommendations', async () => {
    const saved = { ...interests, selectedTagIds: [2] };
    (updateMyInterests as jest.Mock).mockResolvedValue(saved);
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.interests(), interests);
    queryClient.setQueryData(profileKeys.me(), emptyProfile);
    queryClient.setQueryData(competitionKeys.recommended(), { pages: [], pageParams: [] });

    const { result } = await renderHook(() => useUpdateMyInterests(), { wrapper });
    await act(() => result.current.mutateAsync([2]));

    expect(updateMyInterests).toHaveBeenCalledWith([2], expect.anything());
    expect(queryClient.getQueryData(profileKeys.interests())).toEqual(saved);
    expect(queryClient.getQueryState(profileKeys.me())?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(competitionKeys.recommended())?.isInvalidated).toBe(true);
  });

  it('keeps the old interests when saving fails', async () => {
    (updateMyInterests as jest.Mock).mockRejectedValue(new Error('network'));
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(profileKeys.interests(), interests);
    queryClient.setQueryData(profileKeys.me(), emptyProfile);

    const { result } = await renderHook(() => useUpdateMyInterests(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync([2])).rejects.toThrow('network');
    });

    expect(queryClient.getQueryData(profileKeys.interests())).toEqual(interests);
    expect(queryClient.getQueryState(profileKeys.me())?.isInvalidated).toBe(false);
  });
});
