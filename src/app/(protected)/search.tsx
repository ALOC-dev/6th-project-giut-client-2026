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
        // 결과는 공모전 탭 "전체"에서 보여줘요. navigate라서 이 화면은 닫히고 탭으로 돌아가요
        // key: 같은 검색어로 다시 검색해도 목록이 새 요청으로 알아보도록 매번 바꿔요
        router.navigate({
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
