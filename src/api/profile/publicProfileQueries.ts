import { useQuery } from '@tanstack/react-query';

// 공개 프로필 조회 함수는 채팅에서 먼저 만든 것을 그대로 써요
import { fetchPublicProfile } from '../profileApi';

import { profileKeys } from './profileQueries';

// 다른 사용자의 공개 프로필 (역할, 태그, 활동 이력, 공개 포트폴리오, 추천 수 등)
// 내 프로필처럼 화면이 열릴 때마다 뒤에서 한 번 새로 받아요 (staleTime 기본값 0)
// 없는 사용자, 비공개, 차단 관계면 서버가 404를 줘요. 404는 다시 시도하지 않아요 (queryClient 설정)
export function usePublicProfile(userId: number) {
  return useQuery({
    queryKey: profileKeys.public(userId),
    queryFn: () => fetchPublicProfile(userId),
  });
}
