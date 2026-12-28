import { router } from 'expo-router';
import { useMemo } from 'react';

import { useMyProfile } from '@/api/profile';
import {
  createRecommendationMocks,
  getRecommendedContests,
  RecommendationScreen,
} from '@/screens/recommendation';
import type { Contest } from '@/screens/contests/contest';

// ContestCard가 memo라서 렌더마다 새 함수가 생기지 않게 밖에 둬요
function openContest(contest: Contest) {
  router.push({ pathname: '/contest/[id]', params: { id: contest.id } });
}

// 추천 공모전 더보기 (홈의 "OOO님을 위한 추천" 더보기에서 열려요)
export default function RecommendationRoute() {
  // 제목의 이름. 홈에서 이미 받아 둬서 바로 보여요
  const { data } = useMyProfile();
  // 아직 목업이에요. 홈 추천 섹션과 같은 함수로 만들어요. TODO: 추천 API가 생기면 교체
  const contests = useMemo(() => getRecommendedContests(createRecommendationMocks()), []);

  return (
    <RecommendationScreen
      userName={data?.profile?.nickname}
      contests={contests}
      onPressContest={openContest}
    />
  );
}
