import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getMyProfile, updateMyProfile } from './profileApi';

// 저장소에서 프로필 데이터를 찾는 이름표
export const profileKeys = {
  all: ['profile'] as const,
  me: () => [...profileKeys.all, 'me'] as const,
};

// 내 프로필 조회. 저장소에 있으면 그걸 쓰고, 없으면 서버에 요청해요
export function useMyProfile() {
  return useQuery({
    queryKey: profileKeys.me(),
    queryFn: getMyProfile,
  });
}

// 내 프로필 수정. 성공하면 서버가 돌려준 새 프로필로 저장소를 바로 바꿔요
// 그래서 같은 데이터를 쓰는 마이페이지, 홈도 다시 요청하지 않고 새 값을 보여줘요
export function useUpdateMyProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateMyProfile,
    onSuccess: (myProfile) => {
      queryClient.setQueryData(profileKeys.me(), myProfile);
    },
  });
}
