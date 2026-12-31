import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { useState } from 'react';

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
// 이 공모전이 들어 있던 목록의 조회 조건 (수정 화면에서 그 목록을 새로 받아 최신 값을 쓰려고요)
export function findCachedAdminCompetitionListParams(
  queryClient: QueryClient,
  competitionId: number,
): AdminCompetitionListParams | null {
  const lists = queryClient.getQueriesData<AdminCompetitionList>({
    queryKey: [...adminCompetitionKeys.all, 'list'],
  });
  for (const [key, list] of lists) {
    if (list?.competitions.some((item) => item.id === competitionId)) {
      return key[key.length - 1] as AdminCompetitionListParams;
    }
  }
  return null;
}

// 수정 화면용 공모전. 공모전 하나를 조회하는 관리자 API가 없어서, 이 공모전이 있던 목록을 서버에서 새로 받아요
// 목록 캐시 값을 그대로 쓰면, 그 사이 다른 관리자가 고친 내용을 저장하면서 덮어쓸 수 있어서요
// missing: 목록에서 연 적이 없거나(새로고침 등), 새로 받은 목록에 없어요(그 사이 삭제·상태 변경)
export function useFreshAdminCompetition(competitionId: number | null) {
  const queryClient = useQueryClient();
  const [openedAt] = useState(() => Date.now());
  const [opened, setOpened] = useState<AdminCompetition>();
  const [params] = useState(() =>
    competitionId === null
      ? null
      : findCachedAdminCompetitionListParams(queryClient, competitionId),
  );
  const query = useQuery({
    queryKey: adminCompetitionKeys.list(params ?? {}),
    queryFn: ({ signal }) => getAdminCompetitions(params ?? {}, signal),
    enabled: params !== null,
    // 캐시가 있어도 화면을 열 때마다 서버에서 새로 받아요
    refetchOnMount: 'always',
  });

  if (params === null) return { status: 'missing' } as const;
  // 화면을 연 뒤 한 번이라도 새로 받았으면 그 값으로 열어요
  // 그 뒤의 재조회(저장 후 목록 새로 고침 등)로는 로딩으로 돌아가지 않아서, 쓰던 폼이 사라지지 않아요
  const fresh = query.dataUpdatedAt >= openedAt;
  if (!fresh) {
    if (query.isError && !query.isFetching) {
      return { status: 'error', retry: () => void query.refetch() } as const;
    }
    return { status: 'loading' } as const;
  }
  const competition = query.data?.competitions.find((item) => item.id === competitionId);
  // 한 번 열었으면 목록에서 빠져도 그 값으로 계속 열어요
  // 저장한 내용 때문에 목록 조건에서 빠지면(지난 마감일, 검색어와 다른 제목) 폼이 사라져서
  // 저장 뒤 목록으로 돌아가지 못하고 '찾지 못했어요'에 갇혀요. 그 사이 지워졌으면 저장할 때 404로 알려요
  if (competition && competition !== opened) setOpened(competition);
  const shown = competition ?? opened;
  return shown
    ? ({ status: 'ready', competition: shown } as const)
    : ({ status: 'missing' } as const);
}
