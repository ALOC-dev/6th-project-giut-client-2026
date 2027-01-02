import { clearAuthTokens } from '@/auth';
import { setAppIconBadge } from '@/push';
import { clearRecentSearches } from '@/screens/search/recentSearches';
import { setPendingLink } from '@/utils/pendingLink';

// 이 기기에 남은 로그인 정보, 최근 검색어, 이어서 열 링크, 앱 아이콘의 숫자를 지워요. 로그인 정보를 못 지우면 던져요
// 서버 데이터 저장소는 여기서 비우지 않아요. 아직 떠 있는 화면이 토큰 없이 다시 요청할 수 있어서,
// 다음에 로그인한 직후에 비워요 (온보딩, 팀 초대, 공유 프로필 화면)
export async function endSession() {
  await clearAuthTokens();
  setPendingLink(null);
  await setAppIconBadge(0);
  await clearRecentSearches().catch(() => undefined);
}
