import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { profileKeys } from '../profile/profileQueries';
import type { ActivityHistory } from '../profile/types';

import {
  createActivityHistory,
  deleteActivityHistory,
  getMyActivityHistories,
  updateActivityHistory,
} from './activityHistoryApi';
import type { ActivityHistoryRequest } from './types';

// 저장소에서 활동 이력 데이터를 찾는 이름표
export const activityHistoryKeys = {
  all: ['activityHistory'] as const,
  mine: () => [...activityHistoryKeys.all, 'me'] as const,
};

// 내 활동 이력 전체 목록
// 마이페이지와 활동 이력 수정 화면이 같은 데이터를 함께 써요
export function useMyActivityHistories() {
  return useQuery({
    queryKey: activityHistoryKeys.mine(),
    queryFn: getMyActivityHistories,
  });
}

// 추가, 수정, 삭제가 끝나면 성공이든 실패든 서버 값과 맞추려고 새로 받아요
// 내 프로필 응답에도 활동 이력이 들어 있어서 함께 새로 받아요
function useRefreshActivityHistories() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: activityHistoryKeys.mine() });
    void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
  };
}

// 활동 이력을 하나 추가해요
// 성공하면 저장소의 목록에 바로 넣어서 마이페이지에 곧바로 보여요
export function useCreateActivityHistory() {
  const queryClient = useQueryClient();
  const refresh = useRefreshActivityHistories();

  return useMutation({
    mutationFn: (request: ActivityHistoryRequest) => createActivityHistory(request),
    onSuccess: (created) => {
      queryClient.setQueryData<ActivityHistory[]>(activityHistoryKeys.mine(), (items) =>
        items ? [...items.filter((item) => item.id !== created.id), created] : items,
      );
    },
    onSettled: refresh,
  });
}

// 활동 이력 하나를 수정해요
// 성공하면 저장소의 목록을 서버가 준 항목으로 바로 바꿔요
export function useUpdateActivityHistory() {
  const queryClient = useQueryClient();
  const refresh = useRefreshActivityHistories();

  return useMutation({
    mutationFn: ({
      activityHistoryId,
      request,
    }: {
      activityHistoryId: number;
      request: ActivityHistoryRequest;
    }) => updateActivityHistory(activityHistoryId, request),
    onSuccess: (updated) => {
      queryClient.setQueryData<ActivityHistory[]>(activityHistoryKeys.mine(), (items) =>
        items?.map((item) => (item.id === updated.id ? updated : item)),
      );
    },
    onSettled: refresh,
  });
}

// 활동 이력 하나를 지워요
// 성공하면 저장소의 목록에서 바로 빼요
export function useDeleteActivityHistory() {
  const queryClient = useQueryClient();
  const refresh = useRefreshActivityHistories();

  return useMutation({
    mutationFn: (activityHistoryId: number) => deleteActivityHistory(activityHistoryId),
    onSuccess: (_, activityHistoryId) => {
      queryClient.setQueryData<ActivityHistory[]>(activityHistoryKeys.mine(), (items) =>
        items?.filter((item) => item.id !== activityHistoryId),
      );
    },
    onSettled: refresh,
  });
}
