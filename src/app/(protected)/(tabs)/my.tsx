import { router } from 'expo-router';

import { useMyProfile } from '@/api/profile';
import { ErrorView, LoadingView } from '@/components/ui';
import { MOCK_SCRAPS, MyPageScreen, type PortfolioItem, type Scrap } from '@/screens/mypage';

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
      // TODO: 스크랩 목록 API 연결 (이번 범위 밖)
      scraps={MOCK_SCRAPS}
      // TODO: 메뉴 화면이 생기면 이동
      onPressMenu={() => {}}
      onPressCreateProfile={() => router.push('/profile-create')}
      onPressEditProfile={() => router.push('/profile-edit')}
      // TODO: 포트폴리오 편집 화면이 생기면 이동
      onPressEditPortfolio={() => {}}
      onPressPortfolio={openPortfolio}
      // TODO: 활동 이력 편집 화면이 생기면 이동
      onPressEditActivity={() => {}}
      onPressScrap={openScrap}
      onOpenProfileCreate={() => router.push('/profile-create')}
    />
  );
}
