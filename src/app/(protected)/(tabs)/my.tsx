import { router } from 'expo-router';

import { useMyActivityHistories } from '@/api/activity-history';
import { useMyPortfolioItems } from '@/api/portfolio';
import { useMyProfile } from '@/api/profile';
import { ErrorView, LoadingView, useToast } from '@/components/ui';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import {
  getShowcaseItems,
  MOCK_SCRAPS,
  MyPageScreen,
  type PortfolioItem,
  type PortfolioSectionStatus,
  type Scrap,
} from '@/screens/mypage';

function openScrap(scrap: Scrap) {
  if (scrap.kind === 'post') {
    router.push({ pathname: '/contest/[id]', params: { id: scrap.contestId } });
  } else {
    router.push({ pathname: '/team/[id]', params: { id: scrap.teamId } });
  }
}

function openPortfolio(item: PortfolioItem) {
  router.push({ pathname: '/portfolio/[id]', params: { id: String(item.id) } });
}

export default function MyPageRoute() {
  const { data: myProfile, isError, refetch } = useMyProfile();
  // 훅은 return보다 먼저 불러야 해서 프로필 확인 전에 불러요
  const portfolio = useMyPortfolioItems();
  const activity = useMyActivityHistories();

  // 당겨서 새로고침: 내 프로필, 내 포트폴리오, 내 활동 이력을 다시 받아요
  const { show: showToast, props: toastProps } = useToast();
  const { refreshing, onRefresh } = usePullToRefresh(
    [refetch, portfolio.refetch, activity.refetch],
    () => showToast('새로고침하지 못했어요.'),
  );

  // 프로필과 같은 규칙: 데이터가 있으면 다시 불러오다 실패해도 있던 목록을 보여줘요
  const portfolioStatus: PortfolioSectionStatus = portfolio.data
    ? 'ready'
    : portfolio.isError
      ? 'error'
      : 'loading';
  const activityStatus: PortfolioSectionStatus = activity.data
    ? 'ready'
    : activity.isError
      ? 'error'
      : 'loading';
  // 마이페이지에는 공개로 설정한 항목만 공개 순서대로
  const showcaseItems = getShowcaseItems(portfolio.data ?? []);

  // 데이터가 있으면 다시 불러오다 실패해도 있던 화면을 그대로 보여줘요
  // 처음 불러올 때만 로딩 / 실패 화면을 보여줘요
  if (!myProfile) {
    if (!isError) return <LoadingView accessibilityLabel="내 프로필 불러오는 중" />;
    return (
      <ErrorView
        title="프로필을 불러오지 못했어요"
        onRetry={() => void refetch()}
        retryAccessibilityLabel="내 프로필 다시 불러오기"
      />
    );
  }

  return (
    <MyPageScreen
      // 프로필이 생기거나 없어지면 탭과 스크롤 위치를 초기화해요
      key={myProfile.profile?.userId ?? 'empty'}
      myProfile={myProfile}
      portfolioItems={showcaseItems}
      portfolioStatus={portfolioStatus}
      onRetryPortfolio={() => void portfolio.refetch()}
      activityHistories={activity.data ?? []}
      activityStatus={activityStatus}
      onRetryActivity={() => void activity.refetch()}
      // TODO: 스크랩 목록 API 연결 (이번 범위 밖)
      scraps={MOCK_SCRAPS}
      // TODO: 메뉴 화면이 생기면 이동
      onPressMenu={() => {}}
      onPressCreateProfile={() => router.push('/profile-create')}
      onPressEditProfile={() => router.push('/profile-edit')}
      onPressEditPortfolio={() => router.push('/portfolio/edit')}
      onPressPortfolio={openPortfolio}
      onPressAddActivity={() => router.push('/activity-history/new')}
      onPressActivity={(item) =>
        router.push({ pathname: '/activity-history/modify/[id]', params: { id: String(item.id) } })
      }
      onPressScrap={openScrap}
      onOpenProfileCreate={() => router.push('/profile-create')}
      refreshing={refreshing}
      onRefresh={onRefresh}
      toast={toastProps}
    />
  );
}
