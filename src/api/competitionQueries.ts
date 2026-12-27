import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { COMPETITION_PAGE_SIZE, getClosingSoonCompetitions } from './competitionApi';

// 홈 배너에 보여줄 마감 임박 공모전 수
export const CLOSING_SOON_PREVIEW_SIZE = 5;

export const competitionKeys = {
  all: ['competition'] as const,
  closingSoon: () => [...competitionKeys.all, 'closingSoon'] as const,
  closingSoonPreview: () => [...competitionKeys.closingSoon(), 'preview'] as const,
  closingSoonList: () => [...competitionKeys.closingSoon(), 'list'] as const,
};

// 홈 배너: 마감이 가장 가까운 5개
// 화면이 열릴 때마다 뒤에서 한 번 새로 받아요 (staleTime 기본값 0)
export function useClosingSoonPreview() {
  return useQuery({
    queryKey: competitionKeys.closingSoonPreview(),
    queryFn: ({ signal }) =>
      getClosingSoonCompetitions({ size: CLOSING_SOON_PREVIEW_SIZE, signal }),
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
