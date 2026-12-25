import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { createMyProfile, getMyProfile, updateMyProfile } from './profileApi';
import type { MyProfile } from './types';

// 저장소에서 프로필 데이터를 찾는 이름표
export const profileKeys = {
  all: ['profile'] as const,
  me: () => [...profileKeys.all, 'me'] as const,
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
export function useCreateMyProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createMyProfile,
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
