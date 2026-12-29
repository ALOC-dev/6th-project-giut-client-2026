import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { useClosingSoonPreview } from '@/api';
import { useMyInterests, useMyProfile, useUpdateMyInterests } from '@/api/profile';
import { clearAuthTokens } from '@/auth';
import type { ActivityType } from '@/screens/contests/contest';
import { useToast } from '@/components/ui';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { HomeScreen, toInterestOptions } from '@/screens/home';
import { useHasUnreadNotification } from '@/screens/notification';
import { createRecommendationMocks, getRecommendedContests } from '@/screens/recommendation';

export default function HomeRoute() {
  const { data, refetch: refetchProfile } = useMyProfile();
  // 추천 섹션은 아직 목업이에요. TODO: 추천 API가 생기면 서버에서 받아온 목록으로 교체
  const recommendedContests = useMemo(
    () => getRecommendedContests(createRecommendationMocks()),
    [],
  );
  // 일주일 내 마감 배너 (마감이 가장 가까운 5개)
  const closingSoon = useClosingSoonPreview();
  // 종 버튼의 파란 점. 알림 화면에서 읽으면 바로 꺼져요
  const hasUnreadNotification = useHasUnreadNotification();
  // 관심 분야 배너: 고른 관심 분야가 없을 때만 보여줘요. 저장하면 고른 분야가 생겨서 배너가 사라져요
  const interests = useMyInterests();
  const { mutate: saveInterests, isPending: savingInterests } = useUpdateMyInterests();

  // 당겨서 새로고침: 일주일 내 마감, 내 프로필(인사말 이름), 관심 분야(배너)를 다시 받아요
  // 추천 섹션은 아직 목업이라 대상이 아니에요
  const { show: showToast, props: toastProps } = useToast();
  const { refreshing, onRefresh } = usePullToRefresh(
    [closingSoon.refetch, refetchProfile, interests.refetch],
    () => showToast('새로고침하지 못했어요.'),
  );
  const interestBanner =
    interests.data && interests.data.selectedTagIds.length === 0
      ? {
          options: toInterestOptions(interests.data.options),
          maxCount: interests.data.maxCount,
          saving: savingInterests,
          // 실패하면 배너와 고른 분야를 그대로 두고 알려요
          onSubmit: (tagIds: number[]) =>
            saveInterests(tagIds, { onError: () => showToast('관심 분야를 저장하지 못했어요.') }),
        }
      : undefined;

  // 공모전 탭으로 이동 (navigate라서 화면이 쌓이지 않고 탭이 바뀌어요)
  // key: 같은 분야를 다시 눌러도 목록 화면이 새 요청으로 알아보도록 매번 바꿔요
  const openContestList = useCallback((activityType?: ActivityType) => {
    router.navigate({
      pathname: '/contest',
      params: { activity: activityType ?? 'ALL', key: String(Date.now()) },
    });
  }, []);
  const openOnboarding = useCallback(async () => {
    await clearAuthTokens().catch(() => undefined);
    router.replace('/onboarding');
  }, []);

  return (
    <HomeScreen
      userName={data?.profile?.nickname}
      recommendedContests={recommendedContests}
      deadlineContests={closingSoon.data?.contests}
      deadlineError={closingSoon.isError}
      onRetryDeadline={() => void closingSoon.refetch()}
      onOpenClosingSoon={() => router.push('/closing-soon')}
      onOpenRecommendation={() => router.push('/recommendation')}
      onOpenSearch={() => router.push('/search')}
      onOpenNotifications={() => router.push('/notifications')}
      hasUnreadNotification={hasUnreadNotification}
      refreshing={refreshing}
      onRefresh={onRefresh}
      toast={toastProps}
      onOpenContestList={openContestList}
      onOpenOnboarding={openOnboarding}
      interestBanner={interestBanner}
    />
  );
}
