import { router } from 'expo-router';
import { useCallback } from 'react';

import {
  useClosingSoonPreview,
  useRecommendedCompetitions,
  useToggleRecommendedScrap,
} from '@/api';
import { useMyInterests, useMyProfile, useUpdateMyInterests } from '@/api/profile';
import { clearAuthTokens } from '@/auth';
import { previewInAppNotice, unregisterForPushNotifications } from '@/push';
import type { ActivityType } from '@/screens/contests/contest';
import { useToast } from '@/components/ui';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { HomeScreen, toInterestOptions } from '@/screens/home';
import { useHomeGuide } from '@/screens/home-guide';
import { useHasUnreadNotification } from '@/screens/notification';
import { resetIntroSeen } from '@/screens/onboarding/introStorage';
import { showVerifyRequired, useVerificationStatus } from '@/verification';

export default function HomeRoute() {
  const verification = useVerificationStatus();
  const locked = verification === 'locked';
  // 인증 전에는 화면에서 숨기는 것들이라, 인증 여부를 확인한 뒤에 요청해요
  const canLoad = verification === 'open';
  const { data, refetch: refetchProfile } = useMyProfile();
  // 내 관심 분야 추천. 더보기 화면과 같은 저장소라서 여기서 받은 목록이 더보기에 바로 보여요
  const recommended = useRecommendedCompetitions({ enabled: canLoad });
  // 일주일 내 마감 배너 (마감이 가장 가까운 5개)
  const closingSoon = useClosingSoonPreview();
  // 종 버튼의 파란 점. 알림 화면에서 읽으면 바로 꺼져요
  const hasUnreadNotification = useHasUnreadNotification();
  // 관심 분야 배너: 고른 관심 분야가 없을 때만 보여줘요. 저장하면 고른 분야가 생겨서 배너가 사라져요
  const interests = useMyInterests({ enabled: canLoad });
  // 이 기기에서 홈을 처음 볼 때 띄우는 안내
  const guide = useHomeGuide();
  const { mutate: saveInterests, isPending: savingInterests } = useUpdateMyInterests();

  // 당겨서 새로고침: 일주일 내 마감, 내 프로필(인사말 이름), 관심 분야(배너), 추천 공모전을 다시 받아요
  const { show: showToast, props: toastProps } = useToast();
  const { refreshing, onRefresh } = usePullToRefresh(
    // 학생 인증 전에는 잠긴 것들을 서버가 막을 수 있어서, 보이는 마감 임박만 다시 받아요
    locked
      ? [closingSoon.refetch]
      : [closingSoon.refetch, refetchProfile, interests.refetch, recommended.refetch],
    () => showToast('새로고침하지 못했어요.'),
  );
  // 추천 카드 북마크. 실패하면 되돌리고 알려요 (마감 임박 더보기와 같은 문구)
  const recommendedScrappedIds = new Set(
    recommended.data?.pages.flatMap((page) => page.scrappedIds),
  );
  const toggleRecommendedScrap = useToggleRecommendedScrap(
    useCallback(
      (scrapped: boolean) =>
        showToast(scrapped ? '스크랩하지 못했어요.' : '스크랩을 해제하지 못했어요.'),
      [showToast],
    ),
  );
  const interestBanner =
    !locked && interests.data && interests.data.selectedTagIds.length === 0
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
    // 로그인 토큰을 지우기 전에 이 기기로 푸시를 그만 보내게 해요
    await unregisterForPushNotifications();
    await clearAuthTokens().catch(() => undefined);
    // 개발용 버튼이라 인트로부터 다시 보여줘요
    await resetIntroSeen();
    router.replace('/onboarding');
  }, []);

  return (
    <HomeScreen
      verificationLocked={locked}
      userName={data?.profile?.nickname}
      // 데이터가 있으면 다시 받다 실패해도 있던 목록을 보여줘요
      recommendedContests={recommended.data?.pages.flatMap((page) => page.contests)}
      recommendationError={recommended.isError}
      onRetryRecommendation={() => void recommended.refetch()}
      recommendedScrappedIds={recommendedScrappedIds}
      onToggleRecommendationScrap={(contest) =>
        toggleRecommendedScrap(contest.id, !recommendedScrappedIds.has(contest.id))
      }
      deadlineContests={closingSoon.data?.contests}
      deadlineError={closingSoon.isError}
      onRetryDeadline={() => void closingSoon.refetch()}
      onOpenClosingSoon={() => router.push('/closing-soon')}
      onOpenRecommendation={locked ? showVerifyRequired : () => router.push('/recommendation')}
      onOpenSearch={() => router.push('/search')}
      onOpenNotifications={locked ? showVerifyRequired : () => router.push('/notifications')}
      hasUnreadNotification={hasUnreadNotification}
      refreshing={refreshing}
      onRefresh={onRefresh}
      toast={toastProps}
      onOpenContestList={openContestList}
      onOpenOnboarding={openOnboarding}
      interestBanner={interestBanner}
      guideVisible={guide.visible}
      onFinishGuide={guide.finish}
      onOpenGuide={guide.show}
      onPreviewInAppNotice={previewInAppNotice}
    />
  );
}
