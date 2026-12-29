import { router, useLocalSearchParams } from 'expo-router';

import { getApiErrorStatus } from '@/api/errors';
import { useMyPortfolioItems } from '@/api/portfolio';
import { usePublicProfile } from '@/api/profile';
import { ErrorView, LoadingView } from '@/components/ui';
import { PortfolioDetailScreen, PortfolioNotFoundScreen } from '@/screens/portfolio-detail';
import { parseUserId } from '@/screens/user-profile';

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

// userId가 있으면 다른 사람의 포트폴리오, 없으면 내 포트폴리오
// 컴포넌트를 나눠서 내 포트폴리오 목록 조회는 내 포트폴리오일 때만 해요
export default function PortfolioDetailRoute() {
  const params = useLocalSearchParams<{ id?: string | string[]; userId?: string | string[] }>();
  const id = first(params.id);
  const rawUserId = first(params.userId);

  if (rawUserId === undefined) return <MyPortfolioDetail id={id} />;
  // userId가 있는데 숫자가 아니면 잘못된 주소라 서버에 묻지 않아요
  const userId = parseUserId(rawUserId);
  if (userId === undefined) return <PortfolioNotFoundScreen />;
  return <OtherPortfolioDetail userId={userId} id={id} />;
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
      onPressEdit={() =>
        router.push({ pathname: '/portfolio/modify/[id]', params: { id: String(item.id) } })
      }
    />
  );
}

function OtherPortfolioDetail({ userId, id }: { userId: number; id?: string }) {
  // 공개 프로필 응답에 공개 포트폴리오가 들어 있어서 그 안에서 찾아요
  // 프로필 화면에서 들어오면 이미 불러온 프로필을 바로 보여주고, 뒤에서 한 번 새로 받아와요
  const { data: detail, error, isError, refetch } = usePublicProfile(userId);

  // 아직 데이터가 없을 때만 로딩 / 실패 화면
  if (!detail) {
    if (!isError) return <LoadingView accessibilityLabel="포트폴리오 불러오는 중" />;
    // 프로필을 볼 수 없으면(404) 그 사람의 포트폴리오도 볼 수 없어요
    if (getApiErrorStatus(error) === 404) return <PortfolioNotFoundScreen />;
    return (
      <ErrorView
        title="포트폴리오를 불러오지 못했어요"
        onRetry={() => void refetch()}
        retryAccessibilityLabel="포트폴리오 다시 불러오기"
      />
    );
  }

  // 숨긴 포트폴리오는 응답에 없어서 없는 포트폴리오로 보여요
  const item = detail.profile.portfolioItems.find((it) => String(it.id) === id);
  if (!item) return <PortfolioNotFoundScreen />;

  // 다른 사람의 포트폴리오는 편집 버튼 숨김
  return <PortfolioDetailScreen key={item.id} item={item} />;
}
