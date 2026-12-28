import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';

import {
  archiveAdminCompetition,
  archiveAdminCompetitions,
  createAdminCompetition,
  getAdminCompetitions,
  reviewAdminCompetition,
  updateAdminCompetition,
  type ReviewDecision,
  type UpsertAdminCompetitionRequest,
} from './adminCompetitionApi';
import type {
  AdminCompetition,
  AdminCompetitionList,
  AdminCompetitionListParams,
} from './adminCompetitionTypes';
import { ADMIN_QUERY_ROOT } from './adminQueryKeys';

export type AdminCompetitionCountFilter = Pick<
  AdminCompetitionListParams,
  'publicationStatus' | 'closed'
>;

export const adminCompetitionKeys = {
  all: [...ADMIN_QUERY_ROOT, 'competitions'] as const,
  list: (params: AdminCompetitionListParams) =>
    [...adminCompetitionKeys.all, 'list', params] as const,
  count: (filter: AdminCompetitionCountFilter) =>
    [...adminCompetitionKeys.all, 'count', filter] as const,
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
// 조건을 비우면 서버 기본값처럼 삭제된 공모전(ARCHIVED)을 뺀 전체예요
export function useAdminCompetitionCount(filter: AdminCompetitionCountFilter) {
  return useQuery({
    queryKey: adminCompetitionKeys.count(filter),
    queryFn: ({ signal }) => getAdminCompetitions({ ...filter, page: 0, size: 1 }, signal),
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

// 고른 공모전 여러 개 삭제. 일부만 성공해도 목록이 바뀌니 끝나면 항상 새로 받아요
export function useArchiveAdminCompetitions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (competitionIds: number[]) => archiveAdminCompetitions(competitionIds),
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminCompetitionKeys.all }),
  });
}

export type ReviewAdminCompetitionInput = {
  competitionId: number;
  decision: ReviewDecision;
  reason?: string;
  // 검토하면서 고친 내용. 있으면 먼저 저장하고 검토해요
  changes?: UpsertAdminCompetitionRequest;
};

export function useReviewAdminCompetition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      competitionId,
      decision,
      reason,
      changes,
    }: ReviewAdminCompetitionInput) => {
      if (changes) await updateAdminCompetition(competitionId, changes);
      return reviewAdminCompetition(competitionId, decision, reason);
    },
    // 저장만 되고 검토가 실패해도 목록을 새로 받아야 해서, 성공·실패 모두 새로 고쳐요
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminCompetitionKeys.all }),
  });
}

export function useCreateAdminCompetition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminCompetition,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminCompetitionKeys.all }),
  });
}

export function useUpdateAdminCompetition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      competitionId,
      request,
    }: {
      competitionId: number;
      request: UpsertAdminCompetitionRequest;
    }) => updateAdminCompetition(competitionId, request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminCompetitionKeys.all }),
  });
}

// 공모전 하나를 조회하는 관리자 API가 없어서, 이미 불러온 목록에서 찾아요
// 수정 화면을 새로고침하면 목록이 없어서 찾지 못해요
export function findCachedAdminCompetition(
  queryClient: QueryClient,
  competitionId: number,
): AdminCompetition | null {
  const lists = queryClient.getQueriesData<AdminCompetitionList>({
    queryKey: [...adminCompetitionKeys.all, 'list'],
  });
  for (const [, list] of lists) {
    const found = list?.competitions.find((item) => item.id === competitionId);
    if (found) return found;
  }
  return null;
}
