import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader, Toast, type ToastProps } from '@/components/ui';
import type { ActivityType } from '@/screens/contests/contest';
import type { ContestDetail } from '@/screens/contests/contestDetail';
import { color, radius, space, text } from '@/theme';
import { getDday } from '@/utils/date';

import { CategorySection } from './CategorySection';
import { DeadlineSection, type DeadlineContest } from './DeadlineSection';
import { InterestBanner } from './InterestBanner';
import { RecommendationSection } from './RecommendationSection';

// TODO: 관심 분야 기능이 생기면 실제 사용자 정보로 교체 (지금은 '공모전' 선택 가정)
const TEMP_INTEREST: ActivityType = 'COMPETITION';
const RECOMMEND_COUNT = 3;

type HomeScreenProps = {
  userName?: string; // 프로필이 없으면 undefined
  contests: ContestDetail[]; // 추천에 쓰는 목업. TODO: 추천 API가 생기면 교체
  // 일주일 내 마감 배너 (아직 못 받았으면 undefined)
  deadlineContests: DeadlineContest[] | undefined;
  deadlineError: boolean;
  onRetryDeadline: () => void;
  onOpenClosingSoon: () => void; // 일주일 내 마감 더보기
  onOpenSearch: () => void; // 헤더 검색 버튼
  // 당겨서 새로고침
  refreshing: boolean;
  onRefresh: () => void;
  toast?: ToastProps; // 새로고침 실패 안내
  // 분야를 넘기면 그 분야 탭으로, 안 넘기면 전체 탭으로 공모전 목록을 열어요
  onOpenContestList: (activityType?: ActivityType) => void;
  onOpenOnboarding?: () => void;
};

export function HomeScreen({
  userName,
  contests,
  deadlineContests,
  deadlineError,
  onRetryDeadline,
  onOpenClosingSoon,
  onOpenSearch,
  refreshing,
  onRefresh,
  toast,
  onOpenContestList,
  onOpenOnboarding,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const [showBanner, setShowBanner] = useState(true);

  // 관심 분야 + 마감 전 공모전 중 조회수 순
  // TODO: 추천 API가 생기면 서버 추천 결과로 교체
  const recommended = useMemo(
    () =>
      contests
        .filter(
          (contest) => contest.activityType === TEMP_INTEREST && getDday(contest.deadline) >= 0,
        )
        .sort((a, b) => b.views - a.views)
        .slice(0, RECOMMEND_COUNT),
    [contests],
  );

  return (
    <View style={S.container}>
      <View style={{ paddingTop: insets.top }}>
        <AppHeader onPressNotification={() => {}} onPressSearch={onOpenSearch} />
      </View>
      {__DEV__ && onOpenOnboarding && (
        <View style={S.onboardingButtonRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="온보딩 화면 보기"
            onPress={onOpenOnboarding}
            style={({ pressed }) => [S.onboardingButton, pressed && S.onboardingButtonPressed]}
          >
            <Text style={S.onboardingButtonText}>온보딩 보기</Text>
          </Pressable>
        </View>
      )}
      <ScrollView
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
        <DeadlineSection
          contests={deadlineContests}
          isError={deadlineError}
          onRetry={onRetryDeadline}
          onPressMore={onOpenClosingSoon}
        />
        <CategorySection
          onPressAll={() => onOpenContestList()}
          onPressCategory={onOpenContestList}
        />
        {showBanner && (
          <InterestBanner
            onSubmit={() => setShowBanner(false)}
            onClose={() => setShowBanner(false)}
          />
        )}
        {/* 추천이 없어도 섹션은 보여줘요 (목록 자리에 안내) */}
        <RecommendationSection
          userName={userName}
          contests={recommended}
          // 배너를 닫으면 분야 섹션과 바로 붙어서 간격을 더 둬요
          style={!showBanner && S.recommendationSpaced}
        />
      </ScrollView>
      {toast && <Toast {...toast} />}
    </View>
  );
}

const S = StyleSheet.create({
  container: { flex: 1, backgroundColor: color.surface },
  onboardingButtonRow: {
    alignItems: 'flex-end',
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
