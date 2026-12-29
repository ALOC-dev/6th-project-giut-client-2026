import { router } from 'expo-router';
import { useCallback } from 'react';

import { useRecommendedCompetitions, useToggleRecommendedScrap } from '@/api';
import { useMyProfile } from '@/api/profile';
import { useToast } from '@/components/ui';
import { RecommendationScreen } from '@/screens/recommendation';
import type { Contest } from '@/screens/contests/contest';

// ContestCard가 memo라서 렌더마다 새 함수가 생기지 않게 밖에 둬요
function openContest(contest: Contest) {
  router.push({ pathname: '/contest/[id]', params: { id: contest.id } });
}

// 추천 공모전 더보기 (홈의 "OOO님을 위한 추천" 더보기에서 열려요)
export default function RecommendationRoute() {
  // 제목의 이름. 홈에서 이미 받아 둬서 바로 보여요
  const { data } = useMyProfile();
  // 홈 추천 섹션과 같은 저장소라서 홈에서 받은 첫 페이지가 바로 보이고, 내리면 다음 페이지를 이어 받아요
  const recommended = useRecommendedCompetitions();
  const scrappedIds = new Set(recommended.data?.pages.flatMap((page) => page.scrappedIds));

  // 북마크. 홈 추천 섹션과 같은 목록이라 여기서 바꾸면 홈에도 바로 보여요
  const { show: showToast, props: toastProps } = useToast();
  const toggleScrap = useToggleRecommendedScrap(
    useCallback(
      (scrapped: boolean) =>
        showToast(scrapped ? '스크랩하지 못했어요.' : '스크랩을 해제하지 못했어요.'),
      [showToast],
    ),
  );

  return (
    <RecommendationScreen
      userName={data?.profile?.nickname}
      // 데이터가 있으면 다시 받다 실패해도 있던 목록을 보여줘요
      contests={recommended.data?.pages.flatMap((page) => page.contests)}
      isError={recommended.isError}
      onRetry={() => void recommended.refetch()}
      hasNextPage={recommended.hasNextPage}
      isFetchingNextPage={recommended.isFetchingNextPage}
      loadMoreError={recommended.isFetchNextPageError}
      onLoadMore={() => void recommended.fetchNextPage()}
      scrappedIds={scrappedIds}
      onToggleScrap={(contest) => toggleScrap(contest.id, !scrappedIds.has(contest.id))}
      onPressContest={openContest}
      toast={toastProps}
    />
  );
}
