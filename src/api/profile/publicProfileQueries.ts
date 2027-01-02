import { type InfiniteData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import type { PublicProfileDetail } from '@/screens/user-profile/publicProfile';

// 공개 프로필 조회 함수는 채팅에서 먼저 만든 것을 그대로 써요
import { refreshChatUnreadRooms } from '../chatUnreadQueries';
import { fetchPublicProfile } from '../profileApi';

import { profileKeys } from './profileQueries';
import {
  blockUser,
  cancelProfileRecommendation,
  recommendProfile,
  reportProfile,
} from './publicProfileApi';
import type { CreateProfileReportRequest, PublicProfileListResponse } from './types';

// 다른 사용자의 공개 프로필 (역할, 태그, 활동 이력, 공개 포트폴리오, 추천 수 등)
// 내 프로필처럼 화면이 열릴 때마다 뒤에서 한 번 새로 받아요 (staleTime 기본값 0)
// 없는 사용자, 비공개, 차단 관계면 서버가 404를 줘요. 404는 다시 시도하지 않아요 (queryClient 설정)
export function usePublicProfile(userId: number) {
  return useQuery({
    queryKey: profileKeys.public(userId),
    queryFn: () => fetchPublicProfile(userId),
  });
}

// 추천하기(true), 추천 취소(false)
// 누르자마자 공개 프로필 저장소의 추천 상태와 수를 먼저 바꿔서 바로 보여주고,
// 성공하면 서버가 돌려준 값으로 맞추고, 실패하면 누르기 전으로 되돌려요
export function useRecommendProfile(userId: number) {
  const queryClient = useQueryClient();
  const queryKey = profileKeys.public(userId);

  return useMutation({
    mutationFn: (recommend: boolean) =>
      recommend ? recommendProfile(userId) : cancelProfileRecommendation(userId),
    onMutate: async (recommend) => {
      // 누르기 전에 출발한 조회가 늦게 도착해서 바꾼 값을 덮어쓰지 않게 먼저 취소해요
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<PublicProfileDetail>(queryKey);
      if (previous && previous.recommended !== recommend) {
        queryClient.setQueryData<PublicProfileDetail>(queryKey, {
          ...previous,
          recommended: recommend,
          recommendationCount: previous.recommendationCount + (recommend ? 1 : -1),
        });
      }
      return { previous };
    },
    onError: (_error, _recommend, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
    },
    onSuccess: ({ recommended, recommendationCount }) => {
      queryClient.setQueryData<PublicProfileDetail>(
        queryKey,
        (detail) => detail && { ...detail, recommended, recommendationCount },
      );
    },
  });
}

// 차단하기
// 차단하면 그 사람의 공개 프로필을 볼 수 없어서, 저장해 둔 프로필을 지워 다음에 들어올 때 서버에 새로 물어봐요
// 지우는 건 이 훅을 쓰는 화면이 사라질 때예요. 화면에 있는 동안 지우면 곧바로 다시 불러오면서
// 이전 화면으로 돌아가는 사이에 로딩이나 없는 프로필 화면이 잠깐 보여요
// 기웃허브 목록은 탭이라 돌아가도 다시 받지 않아서, 차단에 성공하면 저장된 목록에서 그 사람을 바로 빼요
// 목록은 오래된 것으로 표시만 해 두고 지금 다시 받지는 않아요. 그 목록을 다시 띄울 때 새로 받아요
// (예: 다른 필터로 바꿨다가 돌아올 때, 앱을 다시 열 때)
export function useBlockUser(userId: number) {
  const queryClient = useQueryClient();
  const blocked = useRef(false);

  useEffect(
    () => () => {
      if (blocked.current) queryClient.removeQueries({ queryKey: profileKeys.public(userId) });
    },
    [queryClient, userId],
  );

  return useMutation({
    mutationFn: () => blockUser(userId),
    onSuccess: () => {
      blocked.current = true;
      // 차단하면 그 사람과의 채팅방이 목록에서 빠져서, 채팅 탭의 안 읽은 수도 바로 줄여요
      refreshChatUnreadRooms();
      queryClient.setQueriesData<InfiniteData<PublicProfileListResponse>>(
        { queryKey: profileKeys.publicLists() },
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              profiles: page.profiles?.filter((profile) => profile.userId !== userId) ?? null,
            })),
          },
      );
      void queryClient.invalidateQueries({
        queryKey: profileKeys.publicLists(),
        refetchType: 'none',
      });
    },
  });
}

// 신고하기. 신고는 화면에 보이는 데이터를 바꾸지 않아서 저장소는 건드리지 않아요
export function useReportProfile(userId: number) {
  return useMutation({
    mutationFn: (request: CreateProfileReportRequest) => reportProfile(userId, request),
  });
}
