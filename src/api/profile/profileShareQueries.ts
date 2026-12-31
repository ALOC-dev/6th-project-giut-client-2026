import { useMutation, useQuery } from '@tanstack/react-query';

import { profileKeys } from './profileQueries';
import {
  createMyProfileShareLink,
  createUserProfileShareLink,
  getSharedProfile,
  getSharedProfileTarget,
} from './profileShareApi';

// 공유 링크 발급. userId를 넘기면 그 사용자, 안 넘기면 내 프로필 링크를 만들어요
// 링크가 3시간 뒤 만료돼서 저장해 두지 않고 공유할 때마다 새로 받아요
export function useCreateProfileShareLink(userId?: number) {
  return useMutation({
    mutationFn: () =>
      userId === undefined ? createMyProfileShareLink() : createUserProfileShareLink(userId),
  });
}

// 공유 프로필 카드. 로그인하기 전에는 enabled를 false로 두고 부르지 않아요
export function useSharedProfile(token: string, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: profileKeys.shared(token),
    queryFn: ({ signal }) => getSharedProfile(token, signal),
    enabled: enabled && token.length > 0,
  });
}

// '전체 프로필 보기'를 눌렀을 때 이동할 사용자를 물어봐요
export function useSharedProfileTarget(token: string) {
  return useMutation({
    mutationFn: () => getSharedProfileTarget(token),
  });
}
