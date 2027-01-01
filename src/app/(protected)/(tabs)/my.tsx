import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { useMyCompetitionScraps } from '@/api';

import { useMyActivityHistories } from '@/api/activity-history';
import { useMyPortfolioItems } from '@/api/portfolio';
import { useMyProfile } from '@/api/profile';
import { useMyTeamScraps } from '@/api/team';
import { ErrorView, LoadingView, useToast } from '@/components/ui';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { getShareProfileErrorMessage, useShareProfile } from '@/hooks/useShareProfile';
import {
  getShowcaseItems,
  MyPageScreen,
  toPostScraps,
  toTeamScraps,
  type PortfolioItem,
  type PortfolioSectionStatus,
  type Scrap,
  type ScrapKind,
  type ScrapListState,
  useRefreshScrapsOnFocus,
  useScrapToggle,
} from '@/screens/mypage';
import { MyPageHeader } from '@/screens/mypage/MyPageHeader';
import { LockedTab, useVerificationLock } from '@/verification';

function openScrap(scrap: Scrap) {
  if (scrap.kind === 'post') {
    router.push({ pathname: '/contest/[id]', params: { id: scrap.contestId } });
  } else {
    router.push({ pathname: '/team/[id]', params: { id: scrap.teamId } });
  }
}

// 받은 데이터가 있으면 다시 불러오다 실패해도 있던 목록을 보여줘요 (포트폴리오, 활동 이력과 같은 규칙)
function toListState<T>(
  query: UseInfiniteQueryResult<InfiniteData<T>>,
  items: Scrap[],
): ScrapListState {
  return {
    items,
    status: query.data ? 'ready' : query.isError ? 'error' : 'loading',
    hasNextPage: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMoreError: query.isFetchNextPageError,
  };
}

function openPortfolio(item: PortfolioItem) {
  router.push({ pathname: '/portfolio/[id]', params: { id: String(item.id) } });
}

const openSettings = () => router.push('/settings');

export default function MyPageRoute() {
  // 학생 인증 전에는 서버가 데이터를 주지 않아서, 화면을 띄우지 않고 안내만 보여줘요
  const locked = useVerificationLock();
  return locked ? (
    <LockedTab tab="my" header={<MyPageHeader onPressMenu={openSettings} />} />
  ) : (
    <MyPageContent />
  );
}

function MyPageContent() {
  const { data: myProfile, isError, refetch } = useMyProfile();
  // 훅은 return보다 먼저 불러야 해서 프로필 확인 전에 불러요
  const portfolio = useMyPortfolioItems();
  const activity = useMyActivityHistories();
  // 스크랩은 게시물 탭부터 보여주고, 팀 목록은 팀 탭을 처음 열 때 받아요
  const [scrapKind, setScrapKind] = useState<ScrapKind>('post');
  const [teamScrapOpened, setTeamScrapOpened] = useState(false);
  const postScraps = useMyCompetitionScraps();
  const teamScraps = useMyTeamScraps({ enabled: teamScrapOpened });
  const scrapQueries = { post: postScraps, team: teamScraps };
  useRefreshScrapsOnFocus();

  // 당겨서 새로고침: 내 프로필, 내 포트폴리오, 내 활동 이력, 스크랩을 다시 받아요
  // 팀 스크랩은 팀 탭을 연 적이 있을 때만 다시 받아요
  const { show: showToast, props: toastProps } = useToast();
  const { refreshing, onRefresh } = usePullToRefresh(
    [
      refetch,
      portfolio.refetch,
      activity.refetch,
      postScraps.refetch,
      () => (teamScrapOpened ? teamScraps.refetch() : Promise.resolve({ isError: false })),
    ],
    () => showToast('새로고침하지 못했어요.'),
  );
  const shareProfile = useShareProfile();
  const handleShareProfile = async (nickname: string) => {
    try {
      await shareProfile(nickname);
    } catch (error) {
      showToast(getShareProfileErrorMessage(error));
    }
  };
  // 문구는 공모전 탭, 공모전 상세와 같아요
  const toggleScrap = useScrapToggle((item, saved) => {
    if (item.kind === 'post')
      showToast(saved ? '스크랩하지 못했어요.' : '스크랩을 해제하지 못했어요.');
    else showToast(saved ? '팀을 저장하지 못했어요.' : '팀 저장을 해제하지 못했어요.');
  });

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
      scrap={{
        kind: scrapKind,
        lists: {
          post: toListState(postScraps, toPostScraps(postScraps.data)),
          team: toListState(teamScraps, toTeamScraps(teamScraps.data)),
        },
        onChangeKind: (kind) => {
          setScrapKind(kind);
          if (kind === 'team') setTeamScrapOpened(true);
        },
        onRetry: () => void scrapQueries[scrapKind].refetch(),
        onLoadMore: () => void scrapQueries[scrapKind].fetchNextPage(),
        onToggleSaved: toggleScrap,
      }}
      onPressMenu={openSettings}
      onPressCreateProfile={() => router.push('/profile-create')}
      onPressEditProfile={() => router.push('/profile-edit')}
      onPressShareProfile={() => {
        if (myProfile.profile) void handleShareProfile(myProfile.profile.nickname);
      }}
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
