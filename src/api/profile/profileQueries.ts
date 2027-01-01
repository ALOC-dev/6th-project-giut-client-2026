import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';

import { competitionKeys } from '../competitionQueries';
import { getApiErrorStatus } from '../errors';

import { getMyInterests, updateMyInterests } from './interestApi';
import { createMyProfile, getMyProfile, updateMyProfile } from './profileApi';
import { getPublicProfiles } from './publicProfileApi';
import type { CreateMyProfileRequest, MyProfile, PublicProfileListParams } from './types';

const PROFILE_ALREADY_EXISTS = 409;

// 저장소에서 프로필 데이터를 찾는 이름표
export const profileKeys = {
  all: ['profile'] as const,
  me: () => [...profileKeys.all, 'me'] as const,
  interests: () => [...profileKeys.all, 'interests'] as const,
  public: (userId: number) => [...profileKeys.all, 'public', userId] as const,
  shared: (token: string) => [...profileKeys.all, 'shared', token] as const, // 공유 링크로 연 카드
  blockedUsers: () => [...profileKeys.all, 'blockedUsers'] as const, // 내가 차단한 사용자
  publicLists: () => [...profileKeys.all, 'publicList'] as const, // 필터와 상관없이 모든 목록
  publicList: (filters: Omit<PublicProfileListParams, 'page'>) =>
    [...profileKeys.publicLists(), filters] as const,
};

// 내 프로필 조회
// 저장소에 있으면 바로 보여주고, 화면이 열릴 때마다 뒤에서 한 번 새로 받아 최신 값으로 바꿔요
// (staleTime 기본값 0). 저장소에 없으면 받아올 때까지 로딩 상태예요
export function useMyProfile() {
  return useQuery({
    queryKey: profileKeys.me(),
    queryFn: getMyProfile,
  });
}

// 서버가 돌려준 새 프로필로 저장소를 바로 바꿔요
// 그래서 같은 데이터를 쓰는 마이페이지, 홈도 조회 응답을 기다리지 않고 바로 새 값을 보여줘요
async function storeMyProfile(queryClient: QueryClient, myProfile: MyProfile) {
  // 저장 전에 출발한 조회가 늦게 도착해서 옛 프로필로 덮어쓰지 않게 먼저 취소해요
  await queryClient.cancelQueries({ queryKey: profileKeys.me() });
  queryClient.setQueryData(profileKeys.me(), myProfile);
}

// 내 프로필 만들기. 성공하면 만들어진 프로필로 저장소를 바로 바꿔요
// 이미 프로필이 있으면(409) 실패로 보지 않고 지금 프로필을 받아 와요
// 예: 첫 요청은 서버에서 성공했는데 응답만 못 받아서 다시 누른 경우. 실패로 두면 계속 409라 화면에 갇혀요
export function useCreateMyProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (request: CreateMyProfileRequest) => {
      try {
        return await createMyProfile(request);
      } catch (error) {
        if (getApiErrorStatus(error) === PROFILE_ALREADY_EXISTS) return getMyProfile();
        throw error;
      }
    },
    onSuccess: (myProfile) => storeMyProfile(queryClient, myProfile),
  });
}

// 내 프로필 수정. 성공하면 새 프로필로 저장소를 바로 바꿔요
export function useUpdateMyProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateMyProfile,
    onSuccess: (myProfile) => storeMyProfile(queryClient, myProfile),
  });
}

export function usePublicProfiles(filters: Omit<PublicProfileListParams, 'page'>) {
  return useInfiniteQuery({
    queryKey: profileKeys.publicList(filters),
    queryFn: ({ pageParam, signal }) => getPublicProfiles({ ...filters, page: pageParam }, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.hasNext && lastPage.profiles.length > 0 ? lastPage.page + 1 : undefined,
    placeholderData: keepPreviousData,
  });
}

// 내 관심 분야 (홈 관심 분야 배너)
export function useMyInterests({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    enabled,
    queryKey: profileKeys.interests(),
    queryFn: ({ signal }) => getMyInterests(signal),
  });
}

// 관심 분야 저장. 성공하면 받은 값으로 바로 바꾸고, 관심 분야를 쓰는 내 프로필과 추천 공모전을 다시 받아요
export function useUpdateMyInterests() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateMyInterests,
    onSuccess: (interests) => {
      queryClient.setQueryData(profileKeys.interests(), interests);
      void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
      void queryClient.invalidateQueries({ queryKey: competitionKeys.recommended() });
    },
  });
}
