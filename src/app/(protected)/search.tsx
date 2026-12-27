import { router } from 'expo-router';

import { useTopCompetitions } from '@/api';
import { SearchScreen, useRecentSearches } from '@/screens/search';

// 공모전 검색 (홈과 공모전 탭의 검색 버튼에서 열려요)
export default function SearchRoute() {
  const recent = useRecentSearches();
  const top = useTopCompetitions();

  return (
    <SearchScreen
      recentSearches={recent.searches}
      onRemoveRecent={recent.remove}
      onClearRecent={recent.clear}
      topContests={top.data}
      onSearch={(keyword) => {
        recent.add(keyword);
        // 결과는 공모전 탭 "전체"에서 보여줘요
        // navigate는 탭 화면을 새로 쌓아서, 검색할수록 뒤로 가기(스와이프)가 끝없이 쌓여요
        // dismissTo로 이 화면을 닫고 아래에 있던 탭 화면으로 돌아가요
        // key: 같은 검색어로 다시 검색해도 목록이 새 요청으로 알아보도록 매번 바꿔요
        router.dismissTo({
          pathname: '/contest',
          params: { activity: 'ALL', keyword, key: String(Date.now()) },
        });
      }}
      onPressContest={(contest) =>
        router.push({ pathname: '/contest/[id]', params: { id: contest.id } })
      }
      onBack={() => router.back()}
    />
  );
}
