import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';

import { refreshChatUnreadRooms } from '../chatUnreadQueries';

import { profileKeys } from './profileQueries';
import { getBlockedUsers, unblockUser } from './publicProfileApi';
import type { BlockedUserPage } from './types';

// 내가 차단한 사용자 목록. 아래로 내리면 다음 페이지를 이어 받아요
export function useBlockedUsers() {
  return useInfiniteQuery({
    queryKey: profileKeys.blockedUsers(),
    queryFn: ({ pageParam, signal }) => getBlockedUsers(pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
  });
}

// 차단 해제. 성공하면 목록에서 바로 빼요
export function useUnblockUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: number) => unblockUser(userId),
    onSuccess: async (_status, userId) => {
      // 그 사람과의 채팅방이 다시 보여서, 채팅 탭의 안 읽은 수도 새로 받아요
      refreshChatUnreadRooms();
      const queryKey = profileKeys.blockedUsers();
      // 해제하기 전에 출발한 조회가 늦게 도착해서 뺀 사람을 되살리지 않게 먼저 취소해요
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<InfiniteData<BlockedUserPage>>(
        queryKey,
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              users: page.users.filter((user) => user.userId !== userId),
            })),
          },
      );
      // 한 명이 빠지면 서버의 다음 페이지가 한 칸씩 당겨져서, 그대로 이어 받으면 한 명을 건너뛰어요
      // 받아 둔 페이지를 뒤에서 다시 받아 순서를 맞춰요
      void queryClient.invalidateQueries({ queryKey });
      // 다시 볼 수 있게 된 사람이라, 볼 수 없던 때의 프로필은 지우고 기웃허브 목록은 새로 받아요
      queryClient.removeQueries({ queryKey: profileKeys.public(userId) });
      void queryClient.invalidateQueries({ queryKey: profileKeys.publicLists() });
    },
  });
}
