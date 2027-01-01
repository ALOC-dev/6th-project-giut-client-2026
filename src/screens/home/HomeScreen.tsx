import { useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader, Toast, type ToastProps } from '@/components/ui';
import type { ActivityType, Contest } from '@/screens/contests/contest';
// 저장소를 쓰는 훅까지 딸려 오지 않게 파일을 직접 불러요
import { guideTargetRef } from '@/screens/home-guide/guideTargets';
import { HomeGuide } from '@/screens/home-guide/HomeGuide';
import { color, radius, space, text } from '@/theme';

import { CategorySection } from './CategorySection';
import { DeadlineSection, type DeadlineContest } from './DeadlineSection';
import { InterestBanner } from './InterestBanner';
import type { InterestOption } from './interestCategories';
import { RecommendationSection } from './RecommendationSection';

// 홈 추천 섹션에 보여줄 개수 (전체는 추천 더보기 화면에서)
const RECOMMEND_COUNT = 3;

// 관심 분야 배너에 필요한 값. 고른 관심 분야가 없을 때만 넘겨요
export type InterestBannerState = {
  options: InterestOption[];
  maxCount: number;
  saving: boolean;
  onSubmit: (tagIds: number[]) => void;
};

type HomeScreenProps = {
  verificationLocked?: boolean; // 학생 인증 전이면 종 버튼과 추천을 잠가요
  userName?: string; // 프로필이 없으면 undefined
  recommendedContests: Contest[] | undefined; // 추천 순서대로. 앞에서 3개만 보여줘요 (아직 못 받았으면 undefined)
  recommendationError: boolean; // 추천을 처음 받기에 실패했는지
  onRetryRecommendation: () => void;
  recommendedScrappedIds: Set<string>; // 추천 카드의 북마크
  onToggleRecommendationScrap: (contest: Contest) => void;
  // 일주일 내 마감 배너 (아직 못 받았으면 undefined)
  deadlineContests: DeadlineContest[] | undefined;
  deadlineError: boolean;
  onRetryDeadline: () => void;
  onOpenClosingSoon: () => void; // 일주일 내 마감 더보기
  onOpenRecommendation: () => void; // 추천 공모전 더보기
  onOpenSearch: () => void; // 헤더 검색 버튼
  onOpenNotifications: () => void; // 헤더 종 버튼
  hasUnreadNotification: boolean; // 종 버튼의 파란 점
  // 당겨서 새로고침
  refreshing: boolean;
  onRefresh: () => void;
  toast?: ToastProps; // 새로고침 실패 안내
  // 분야를 넘기면 그 분야 탭으로, 안 넘기면 전체 탭으로 공모전 목록을 열어요
  onOpenContestList: (activityType?: ActivityType) => void;
  onOpenOnboarding?: () => void;
  interestBanner?: InterestBannerState; // 없으면 배너를 숨겨요 (관심 분야가 있거나 아직 못 받았을 때)
  // 첫 방문 안내. 이 기기에서 홈을 처음 볼 때 띄워요
  guideVisible?: boolean;
  onFinishGuide?: () => void;
  onOpenGuide?: () => void; // 개발 중 안내를 다시 보는 버튼
  onPreviewInAppNotice?: () => void; // 개발 중 앱 안 알림 카드를 보는 버튼
};

export function HomeScreen({
  verificationLocked = false,
  userName,
  recommendedContests,
  recommendationError,
  onRetryRecommendation,
  recommendedScrappedIds,
  onToggleRecommendationScrap,
  deadlineContests,
  deadlineError,
  onRetryDeadline,
  onOpenClosingSoon,
  onOpenRecommendation,
  onOpenSearch,
  onOpenNotifications,
  hasUnreadNotification,
  refreshing,
  onRefresh,
  toast,
  onOpenContestList,
  onOpenOnboarding,
  interestBanner,
  guideVisible = false,
  onFinishGuide,
  onOpenGuide,
  onPreviewInAppNotice,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  // 닫기를 누르면 앱을 다시 켤 때까지 숨겨요
  const [bannerClosed, setBannerClosed] = useState(false);
  const showBanner = interestBanner !== undefined && !bannerClosed;

  const recommended = recommendedContests?.slice(0, RECOMMEND_COUNT);

  return (
    <View style={S.container}>
      <View style={{ paddingTop: insets.top }}>
        <AppHeader
          onPressNotification={onOpenNotifications}
          onPressSearch={onOpenSearch}
          hasUnreadNotification={hasUnreadNotification}
          notificationLocked={verificationLocked}
        />
      </View>
      {/* 개발 중에만 보이는 버튼: 온보딩, 첫 방문 안내 다시 보기, 앱 안 알림 카드 보기 */}
      {__DEV__ && (onOpenOnboarding || onOpenGuide || onPreviewInAppNotice) && (
        <View style={S.onboardingButtonRow}>
          {onPreviewInAppNotice && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="앱 안 알림 카드 보기"
              onPress={onPreviewInAppNotice}
              style={({ pressed }) => [S.onboardingButton, pressed && S.onboardingButtonPressed]}
            >
              <Text style={S.onboardingButtonText}>알림 카드 보기</Text>
            </Pressable>
          )}
          {onOpenGuide && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="첫 방문 안내 보기"
              onPress={onOpenGuide}
              style={({ pressed }) => [S.onboardingButton, pressed && S.onboardingButtonPressed]}
            >
              <Text style={S.onboardingButtonText}>안내 보기</Text>
            </Pressable>
          )}
          {onOpenOnboarding && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="온보딩 화면 보기"
              onPress={onOpenOnboarding}
              style={({ pressed }) => [S.onboardingButton, pressed && S.onboardingButtonPressed]}
            >
              <Text style={S.onboardingButtonText}>온보딩 보기</Text>
            </Pressable>
          )}
        </View>
      )}
      <ScrollView
        ref={scrollRef}
        testID="home-scroll"
        refreshControl={
          // 공모전 목록과 같은 파란 로딩 표시
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={color.brand}
            colors={[color.brand]}
          />
        }
      >
        {/* 일주일 내 마감 공모전. 없으면 안내 카드를 보여줘요 */}
        {/* 첫 방문 안내가 짚는 곳이라 위치를 잴 수 있게 감싸요 */}
        <View ref={guideTargetRef('home.deadline')} collapsable={false}>
          <DeadlineSection
            contests={deadlineContests}
            isError={deadlineError}
            onRetry={onRetryDeadline}
            onPressMore={onOpenClosingSoon}
          />
        </View>
        <View ref={guideTargetRef('home.category')} collapsable={false}>
          <CategorySection
            onPressAll={() => onOpenContestList()}
            onPressCategory={onOpenContestList}
          />
        </View>
        {interestBanner && !bannerClosed && (
          <InterestBanner
            options={interestBanner.options}
            maxCount={interestBanner.maxCount}
            saving={interestBanner.saving}
            onSubmit={interestBanner.onSubmit}
            onClose={() => setBannerClosed(true)}
          />
        )}
        {/* 추천이 없어도 섹션은 보여줘요 (목록 자리에 안내) */}
        <RecommendationSection
          locked={verificationLocked}
          userName={userName}
          contests={recommended}
          isError={recommendationError}
          onRetry={onRetryRecommendation}
          scrappedIds={recommendedScrappedIds}
          onToggleScrap={onToggleRecommendationScrap}
          onPressMore={onOpenRecommendation}
          // 배너를 닫으면 분야 섹션과 바로 붙어서 간격을 더 둬요
          style={!showBanner && S.recommendationSpaced}
        />
      </ScrollView>
      {toast && <Toast {...toast} />}
      {onFinishGuide && (
        <HomeGuide
          visible={guideVisible}
          onFinish={onFinishGuide}
          onStartTour={() => scrollRef.current?.scrollTo({ y: 0, animated: false })}
        />
      )}
    </View>
  );
}

const S = StyleSheet.create({
  container: { flex: 1, backgroundColor: color.surface },
  onboardingButtonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: space[2],
    paddingHorizontal: space[4],
  },
  onboardingButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: space[3],
  },
  onboardingButtonPressed: {
    opacity: 0.65,
  },
  onboardingButtonText: {
    ...text.meta,
    color: color.brandStrong,
    backgroundColor: color.brandTint,
    borderRadius: radius.full,
    paddingHorizontal: space[2.5],
    paddingVertical: space[1.5],
    overflow: 'hidden',
  },
  recommendationSpaced: { marginTop: space[4] },
});
