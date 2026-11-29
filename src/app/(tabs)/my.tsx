import { router } from 'expo-router';

import {
  MOCK_MY_PROFILE,
  MOCK_SCRAPS,
  MyPageScreen,
  type PortfolioItem,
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
  // TODO: API 연결 시 로딩 / 실패 화면 추가
  return (
    <MyPageScreen
      // 프로필이 생기거나 없어지면 탭과 스크롤 위치를 초기화해요
      key={MOCK_MY_PROFILE.profile?.userId ?? 'empty'}
      myProfile={MOCK_MY_PROFILE}
      scraps={MOCK_SCRAPS}
      // TODO: 메뉴 화면이 생기면 이동
      // FIXME: 프로필 만들기 개발용 임시 진입. PR 올리기 전에 () => {}로 되돌리기
      onPressMenu={() => router.push('/profile-create')}
      onPressCreateProfile={() => router.push('/profile-create')}
      onPressEditProfile={() => router.push('/profile-edit')}
      // TODO: 포트폴리오 편집 화면이 생기면 이동
      onPressEditPortfolio={() => {}}
      onPressPortfolio={openPortfolio}
      // TODO: 활동 이력 편집 화면이 생기면 이동
      onPressEditActivity={() => {}}
      onPressScrap={openScrap}
    />
  );
}
