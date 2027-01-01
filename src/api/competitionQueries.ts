import {
  useInfiniteQuery,
  useQueries,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryKey,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';

import {
  COMPETITION_PAGE_SIZE,
  getClosingSoonCompetitions,
  getMyCompetitionScraps,
  getRecommendedCompetitions,
  getCompetitionSchedule,
  getTopCompetitions,
  RECOMMENDED_PAGE_SIZE,
  SCRAP_PAGE_SIZE,
  setCompetitionScrap,
  type CompetitionPage,
  type CompetitionSchedule,
} from './competitionApi';
import { subscribeCompetitionChange, type CompetitionChange } from './competitionEvents';

// 홈 배너에 보여줄 마감 임박 공모전 수
export const CLOSING_SOON_PREVIEW_SIZE = 5;

export const competitionKeys = {
  all: ['competition'] as const,
  closingSoon: () => [...competitionKeys.all, 'closingSoon'] as const,
  closingSoonPreview: () => [...competitionKeys.closingSoon(), 'preview'] as const,
  closingSoonList: () => [...competitionKeys.closingSoon(), 'list'] as const,
  top: () => [...competitionKeys.all, 'top'] as const,
  scraps: () => [...competitionKeys.all, 'scraps'] as const,
  recommended: () => [...competitionKeys.all, 'recommended'] as const,
  schedule: (competitionId: number) => [...competitionKeys.all, 'schedule', competitionId] as const,
};

// 접수 마감 시각은 자주 바뀌지 않아서 5분 동안은 다시 받지 않아요
const SCHEDULE_STALE_TIME = 5 * 60 * 1000;

// 받은 마감 시각을 공모전 ID로 묶어요
// 컴포넌트 밖에 한 번만 만들어 둬야 TanStack Query가 결과가 같을 때 이전 값을 그대로 돌려줘요
function combineSchedules(results: UseQueryResult<CompetitionSchedule>[]) {
  const schedules = new Map<number, CompetitionSchedule>();
  results.forEach(({ data }) => {
    if (data) schedules.set(data.competitionId, data);
  });
  return { schedules, settled: results.every(({ isPending }) => !isPending) };
}

// 여러 공모전의 접수 마감 시각을 한꺼번에 받아요 (공모전마다 요청 하나씩, 동시에 보내요)
// settled: 모든 요청이 성공하거나 실패해서 끝났는지
// schedules: 받은 공모전만 들어 있어요. 404는 found: false로 들어가요
export function useCompetitionSchedules(competitionIds: number[]) {
  return useQueries({
    queries: competitionIds.map((competitionId) => ({
      queryKey: competitionKeys.schedule(competitionId),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getCompetitionSchedule(competitionId, signal),
      staleTime: SCHEDULE_STALE_TIME,
    })),
    combine: combineSchedules,
  });
}

// 검색 화면의 인기 공모전 (상위 5개)
export function useTopCompetitions() {
  return useQuery({
    queryKey: competitionKeys.top(),
    queryFn: ({ signal }) => getTopCompetitions(signal),
  });
}

// 홈 배너: 마감이 가장 가까운 5개
// 화면이 열릴 때마다 뒤에서 한 번 새로 받아요 (staleTime 기본값 0)
export function useClosingSoonPreview() {
  return useQuery({
    queryKey: competitionKeys.closingSoonPreview(),
    queryFn: ({ signal }) =>
      getClosingSoonCompetitions({ size: CLOSING_SOON_PREVIEW_SIZE, signal }),
  });
}

// 마이페이지 스크랩 (게시물 탭): 아래로 내리면 다음 페이지를 이어서 받아요
export function useMyCompetitionScraps({ enabled = true }: { enabled?: boolean } = {}) {
  return useInfiniteQuery({
    queryKey: competitionKeys.scraps(),
    queryFn: ({ pageParam, signal }) =>
      getMyCompetitionScraps({ page: pageParam, size: SCRAP_PAGE_SIZE, signal }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
    enabled,
  });
}

// 내 관심 분야 추천 공모전: 홈 추천 섹션은 첫 페이지 앞부분을, 더보기 화면은 아래로 내리며 이어서 받아요
// 두 화면이 같은 저장소를 써서 홈에서 받은 목록이 더보기 화면에 바로 보여요
export function useRecommendedCompetitions({ enabled = true }: { enabled?: boolean } = {}) {
  return useInfiniteQuery({
    enabled,
    queryKey: competitionKeys.recommended(),
    queryFn: ({ pageParam, signal }) =>
      getRecommendedCompetitions({ page: pageParam, size: RECOMMENDED_PAGE_SIZE, signal }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
  });
}

// 마감 임박 더보기: 아래로 내리면 다음 페이지를 이어서 받아요
export function useClosingSoonCompetitions() {
  return useInfiniteQuery({
    queryKey: competitionKeys.closingSoonList(),
    queryFn: ({ pageParam, signal }) =>
      getClosingSoonCompetitions({ page: pageParam, size: COMPETITION_PAGE_SIZE, signal }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
  });
}

// 받아 둔 마감 임박 목록에서 한 공모전의 스크랩 상태, 스크랩 수, 조회수를 바꿔요
// 스크랩 상태가 실제로 바뀔 때만 스크랩 수를 1 늘리거나 줄여서, 같은 변경이 두 번 와도 한 번만 반영돼요
export function patchCompetitionInPages(
  data: InfiniteData<CompetitionPage> | undefined,
  competitionId: string,
  { scrapped, scraps, views }: CompetitionChange,
): InfiniteData<CompetitionPage> | undefined {
  if (!data) return data;
  const wasScrapped = data.pages.some((page) => page.scrappedIds.includes(competitionId));
  const delta = scrapped === undefined || scrapped === wasScrapped ? 0 : scrapped ? 1 : -1;

  return {
    ...data,
    pages: data.pages.map((page) => {
      if (!page.contests.some((contest) => contest.id === competitionId)) return page;
      const others = page.scrappedIds.filter((id) => id !== competitionId);
      return {
        ...page,
        scrappedIds:
          scrapped === undefined
            ? page.scrappedIds
            : scrapped
              ? [...others, competitionId]
              : others,
        contests: page.contests.map((contest) =>
          contest.id !== competitionId
            ? contest
            : {
                ...contest,
                scraps: scraps ?? Math.max(0, contest.scraps + delta),
                views: views ?? contest.views,
              },
        ),
      };
    }),
  };
}

// 페이지로 받은 공모전 목록의 스크랩 토글 (마감 임박 더보기, 추천 공모전)
// - 누르면 바로 바뀌어 보이고, 실패하면 되돌린 뒤 onFail로 알려요
// - 같은 공모전을 연달아 누르면 요청을 순서대로 보내요 (서버에 나중 요청이 먼저 닿아 어긋나지 않게)
// - 다른 화면(공모전 상세, 공모전 목록)에서 바꾼 스크랩도 받아서 맞춰요
// getQueryKey는 렌더마다 바뀌지 않는 함수를 넘겨요 (competitionKeys.closingSoonList 같은)
function useToggleScrapInPages(getQueryKey: () => QueryKey, onFail: (scrapped: boolean) => void) {
  const queryClient = useQueryClient();
  const queue = useRef(new Map<string, Promise<unknown>>());
  const latest = useRef(new Map<string, number>());

  const patch = useCallback(
    (competitionId: string, change: CompetitionChange) =>
      queryClient.setQueryData<InfiniteData<CompetitionPage>>(getQueryKey(), (data) =>
        patchCompetitionInPages(data, competitionId, change),
      ),
    [getQueryKey, queryClient],
  );

  useEffect(
    () =>
      subscribeCompetitionChange((competitionId, change) => {
        // 이 화면에서 보내는 중인 공모전은 무시해요
        // 먼저 보낸 요청의 성공 알림이 방금 다시 누른 상태를 되돌리지 않게 하려는 거예요
        if (queue.current.has(competitionId)) return;
        patch(competitionId, change);
      }),
    [patch],
  );

  return useCallback(
    (competitionId: string, scrapped: boolean) => {
      patch(competitionId, { scrapped });
      const order = (latest.current.get(competitionId) ?? 0) + 1;
      latest.current.set(competitionId, order);

      const previous = queue.current.get(competitionId) ?? Promise.resolve();
      const request = previous
        .catch(() => undefined)
        .then(() => setCompetitionScrap(competitionId, scrapped));
      queue.current.set(competitionId, request);

      request
        .catch(() => {
          // 그 사이 다시 눌렀으면 마지막 요청의 결과를 따라요
          if (latest.current.get(competitionId) !== order) return;
          patch(competitionId, { scrapped: !scrapped });
          onFail(scrapped);
        })
        .finally(() => {
          if (queue.current.get(competitionId) === request) queue.current.delete(competitionId);
        });
    },
    [onFail, patch],
  );
}

// 마감 임박 더보기 화면의 스크랩 토글
export function useToggleClosingSoonScrap(onFail: (scrapped: boolean) => void) {
  return useToggleScrapInPages(competitionKeys.closingSoonList, onFail);
}

// 추천 공모전(홈 추천 섹션, 추천 더보기)의 스크랩 토글. 두 화면이 같은 목록을 써서 한쪽에서 누르면 다른 쪽도 바뀌어요
export function useToggleRecommendedScrap(onFail: (scrapped: boolean) => void) {
  return useToggleScrapInPages(competitionKeys.recommended, onFail);
}
