import { useLocalSearchParams } from 'expo-router';

import { useMyProfile } from '@/api/profile';
import { ErrorView, LoadingView } from '@/components/ui';
import { PortfolioDetailScreen, PortfolioNotFoundScreen } from '@/screens/portfolio-detail';
import { getPublicProfile } from '@/screens/user-profile';

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

// userId가 있으면 다른 사람의 포트폴리오, 없으면 내 포트폴리오
export default function PortfolioDetailRoute() {
  const params = useLocalSearchParams<{ id?: string | string[]; userId?: string | string[] }>();
  const id = first(params.id);
  const userId = first(params.userId);

  // 훅은 조건 안에서 부를 수 없어서 다른 사람의 포트폴리오일 때도 불러요
  // 마이페이지에서 들어오면 이미 불러온 데이터를 바로 보여주고, 뒤에서 한 번 새로 받아와요
  const { data: myProfile, isError, refetch } = useMyProfile();

  // 내 포트폴리오인데 아직 데이터가 없을 때만 로딩 / 실패 화면
  if (!userId && !myProfile) {
    if (!isError) return <LoadingView accessibilityLabel="포트폴리오 불러오는 중" />;
    return (
      <ErrorView
        title="포트폴리오를 불러오지 못했어요"
        onRetry={() => void refetch()}
        retryAccessibilityLabel="포트폴리오 다시 불러오기"
      />
    );
  }

  // TODO: 다른 사람의 포트폴리오는 공개 프로필 API 연결 시 교체
  const items = userId
    ? (getPublicProfile(userId)?.profile.portfolioItems ?? [])
    : (myProfile?.profile?.portfolioItems ?? []);
  const item = items.find((it) => String(it.id) === id);
  if (!item) return <PortfolioNotFoundScreen />;

  return (
    <PortfolioDetailScreen
      key={item.id}
      item={item}
      // 다른 사람의 포트폴리오는 편집 버튼 숨김
      // TODO: 포트폴리오 편집 화면이 생기면 이동
      onPressEdit={userId ? undefined : () => {}}
    />
  );
}
