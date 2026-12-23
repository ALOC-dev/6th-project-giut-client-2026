import { useLocalSearchParams } from 'expo-router';

import { useMyPortfolioItems } from '@/api/portfolio';
import { ErrorView, LoadingView } from '@/components/ui';
import { PortfolioDetailScreen, PortfolioNotFoundScreen } from '@/screens/portfolio-detail';
import { getPublicProfile } from '@/screens/user-profile';

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

// userId가 있으면 다른 사람의 포트폴리오, 없으면 내 포트폴리오
// 컴포넌트를 나눠서 내 포트폴리오 목록 조회는 내 포트폴리오일 때만 해요
export default function PortfolioDetailRoute() {
  const params = useLocalSearchParams<{ id?: string | string[]; userId?: string | string[] }>();
  const id = first(params.id);
  const userId = first(params.userId);

  return userId ? <OtherPortfolioDetail userId={userId} id={id} /> : <MyPortfolioDetail id={id} />;
}

function MyPortfolioDetail({ id }: { id?: string }) {
  // 마이페이지와 같은 포트폴리오 목록을 써요
  // 마이페이지에서 들어오면 이미 불러온 목록을 바로 보여주고, 뒤에서 한 번 새로 받아와요
  const { data: portfolioItems, isError, refetch } = useMyPortfolioItems();

  // 아직 데이터가 없을 때만 로딩 / 실패 화면
  if (!portfolioItems) {
    if (!isError) return <LoadingView accessibilityLabel="포트폴리오 불러오는 중" />;
    return (
      <ErrorView
        title="포트폴리오를 불러오지 못했어요"
        onRetry={() => void refetch()}
        retryAccessibilityLabel="포트폴리오 다시 불러오기"
      />
    );
  }

  const item = portfolioItems.find((it) => String(it.id) === id);
  if (!item) return <PortfolioNotFoundScreen />;

  return (
    <PortfolioDetailScreen
      key={item.id}
      item={item}
      // TODO: 포트폴리오 편집 화면이 생기면 이동
      onPressEdit={() => {}}
    />
  );
}

// TODO: 공개 프로필 API 연결 시 교체
function OtherPortfolioDetail({ userId, id }: { userId: string; id?: string }) {
  const item = getPublicProfile(userId)?.profile.portfolioItems.find((it) => String(it.id) === id);
  if (!item) return <PortfolioNotFoundScreen />;

  // 다른 사람의 포트폴리오는 편집 버튼 숨김
  return <PortfolioDetailScreen key={item.id} item={item} />;
}
