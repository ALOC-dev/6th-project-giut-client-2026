import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { archiveAdminCompetition, getAdminCompetitions } from './adminCompetitionApi';
import type { AdminCompetitionListParams, PublicationStatus } from './adminCompetitionTypes';
import { ADMIN_QUERY_ROOT } from './adminQueryKeys';

export const adminCompetitionKeys = {
  all: [...ADMIN_QUERY_ROOT, 'competitions'] as const,
  list: (params: AdminCompetitionListParams) =>
    [...adminCompetitionKeys.all, 'list', params] as const,
  count: (status: PublicationStatus | 'ALL') =>
    [...adminCompetitionKeys.all, 'count', status] as const,
};

export function useAdminCompetitions(params: AdminCompetitionListParams) {
  return useQuery({
    queryKey: adminCompetitionKeys.list(params),
    queryFn: ({ signal }) => getAdminCompetitions(params, signal),
    // 페이지나 탭을 바꾸는 동안 이전 표를 그대로 보여줘요
    placeholderData: keepPreviousData,
  });
}

// 탭 옆 건수: 건수 API가 없어서 1개만 받아 전체 개수(totalElements)를 써요
// 'ALL'은 서버 기본값처럼 보관(ARCHIVED)을 뺀 전체예요
export function useAdminCompetitionCount(status: PublicationStatus | 'ALL') {
  return useQuery({
    queryKey: adminCompetitionKeys.count(status),
    queryFn: ({ signal }) =>
      getAdminCompetitions(
        { page: 0, size: 1, publicationStatus: status === 'ALL' ? undefined : status },
        signal,
      ),
    select: (data) => data.totalElements,
  });
}

export function useArchiveAdminCompetition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: archiveAdminCompetition,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminCompetitionKeys.all }),
  });
}
