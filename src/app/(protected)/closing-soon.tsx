import { useCallback } from 'react';

import { useClosingSoonCompetitions, useToggleClosingSoonScrap } from '@/api';
import { useToast } from '@/components/ui';
import { ClosingSoonScreen } from '@/screens/closing-soon';
import { showVerifyRequired, useVerificationLock } from '@/verification';

// 마감 임박 더보기 (홈의 "일주일 내 마감" 더보기에서 열려요)
export default function ClosingSoonRoute() {
  const locked = useVerificationLock();
  const {
    data,
    isError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = useClosingSoonCompetitions();
  const pages = data?.pages;
  const scrappedIds = new Set(pages?.flatMap((page) => page.scrappedIds));

  const { show: showToast, props: toastProps } = useToast();
  const toggleScrap = useToggleClosingSoonScrap(
    useCallback(
      (scrapped: boolean) =>
        showToast(scrapped ? '스크랩하지 못했어요.' : '스크랩을 해제하지 못했어요.'),
      [showToast],
    ),
  );

  return (
    <ClosingSoonScreen
      contests={pages?.flatMap((page) => page.contests)}
      // 전체 개수는 가장 최근에 받은 페이지 기준이에요
      total={pages?.[pages.length - 1]?.totalElements ?? 0}
      scrappedIds={scrappedIds}
      isError={isError}
      onRetry={() => void refetch()}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      loadMoreError={isFetchNextPageError}
      onLoadMore={() => void fetchNextPage()}
      scrapLocked={locked}
      onToggleScrap={
        locked
          ? showVerifyRequired
          : (contest) => toggleScrap(contest.id, !scrappedIds.has(contest.id))
      }
      toast={toastProps}
    />
  );
}
