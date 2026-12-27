import { useClosingSoonCompetitions } from '@/api';
import { ClosingSoonScreen } from '@/screens/closing-soon';

// 마감 임박 더보기 (홈의 "일주일 내 마감" 더보기에서 열려요)
export default function ClosingSoonRoute() {
  const { data, isError, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useClosingSoonCompetitions();
  const pages = data?.pages;

  return (
    <ClosingSoonScreen
      contests={pages?.flatMap((page) => page.contests)}
      // 전체 개수는 가장 최근에 받은 페이지 기준이에요
      total={pages?.[pages.length - 1]?.totalElements ?? 0}
      scrappedIds={new Set(pages?.flatMap((page) => page.scrappedIds))}
      isError={isError}
      onRetry={() => void refetch()}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      onLoadMore={() => void fetchNextPage()}
    />
  );
}
