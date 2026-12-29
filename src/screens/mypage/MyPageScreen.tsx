import { Pressable, RefreshControl, ScrollView, Share, StyleSheet, View } from 'react-native';

import { ProfileCard } from '@/components/profile/ProfileCard';
import { FolderTabBar } from '@/components/tabs/FolderTabBar';
import { Text, Toast, type ToastProps } from '@/components/ui';
import { color, radius, space, text } from '@/theme';

import { ActivityHistorySection } from './ActivityHistorySection';
import { MyPageHeader } from './MyPageHeader';
import type { ActivityHistory, MyProfile, PortfolioItem } from './myProfile';
import { MyProfileActions } from './MyProfileActions';
import { PortfolioSection, type PortfolioSectionStatus } from './PortfolioSection';
import { ProfileEmptyCard } from './ProfileEmptyCard';
import type { Scrap } from './scrap';
import { ScrapSection } from './ScrapSection';
import { useSectionTabs } from './useSectionTabs';

type MyPageTab = 'portfolio' | 'activity' | 'scrap';

// 화면에 나오는 순서
const TABS: readonly { key: MyPageTab; label: string }[] = [
  { key: 'portfolio', label: '포트폴리오' },
  { key: 'activity', label: '활동 이력' },
  { key: 'scrap', label: '스크랩' },
];
const TAB_KEYS = TABS.map(({ key }) => key);

type MyPageScreenProps = {
  myProfile: MyProfile;
  portfolioItems: PortfolioItem[]; // 마이페이지에 보여줄 공개 포트폴리오 (공개 순서대로)
  portfolioStatus: PortfolioSectionStatus;
  onRetryPortfolio: () => void;
  activityHistories: ActivityHistory[]; // 내 활동 이력 전체
  activityStatus: PortfolioSectionStatus;
  onRetryActivity: () => void;
  scraps: Scrap[];
  onPressMenu: () => void;
  onPressCreateProfile: () => void;
  onPressEditProfile: () => void;
  onPressEditPortfolio: () => void;
  onPressPortfolio: (item: PortfolioItem) => void;
  onPressAddActivity: () => void;
  onPressActivity: (item: ActivityHistory) => void; // 활동 이력 하나를 누르면 수정 화면으로
  onPressScrap: (scrap: Scrap) => void;
  // 당겨서 새로고침
  refreshing: boolean;
  onRefresh: () => void;
  toast?: ToastProps; // 새로고침 실패 안내
  // 개발용 임시 진입. 목데이터에 프로필이 있어서 프로필 만들기 버튼이 안 보여요
  // TODO: 로그인 연동 후 프로필이 없으면 프로필 만들기로 보내게 되면 지우기
  onOpenProfileCreate?: () => void;
};

export function MyPageScreen({
  myProfile,
  portfolioItems,
  portfolioStatus,
  onRetryPortfolio,
  activityHistories,
  activityStatus,
  onRetryActivity,
  scraps,
  onPressMenu,
  onPressCreateProfile,
  onPressEditProfile,
  onPressEditPortfolio,
  onPressPortfolio,
  onPressAddActivity,
  onPressActivity,
  onPressScrap,
  refreshing,
  onRefresh,
  toast,
  onOpenProfileCreate,
}: MyPageScreenProps) {
  const { profile, summary } = myProfile;

  const {
    tab,
    handlePressTab,
    scrollRef,
    scrollProps,
    onTabBarLayout,
    onSectionsLayout,
    onSectionLayout,
  } = useSectionTabs(TAB_KEYS, space[4]);

  // TODO: API 연결 시 공유 링크 발급(POST /api/users/me/profile-share-links) 후 링크도 함께 공유
  const handleShare = (nickname: string) => {
    Share.share({ message: `${nickname}님의 기웃 프로필` }).catch(() => {});
  };

  return (
    <View style={S.screen}>
      <MyPageHeader onPressMenu={onPressMenu} />
      {__DEV__ && onOpenProfileCreate && (
        <View style={S.devButtonRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="프로필 만들기 화면 보기"
            onPress={onOpenProfileCreate}
            style={({ pressed }) => [S.devButton, pressed && S.devButtonPressed]}
          >
            <Text style={S.devButtonText}>프로필 만들기</Text>
          </Pressable>
        </View>
      )}

      {/* stickyHeaderIndices가 순서를 세기 때문에 [프로필, 탭, 구역들] 순서를 지켜요 */}
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={S.content}
        stickyHeaderIndices={[1]}
        testID="mypage-scroll"
        refreshControl={
          // 공모전 목록과 같은 파란 로딩 표시
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={color.brand}
            colors={[color.brand]}
          />
        }
        {...scrollProps}
      >
        <View style={S.profile}>
          {profile ? (
            <ProfileCard
              profile={profile}
              recommendationCount={summary.receivedRecommendationCount}
              collaborationCount={summary.collaborationCount}
              actions={
                <MyProfileActions
                  onPressEdit={onPressEditProfile}
                  onPressShare={() => handleShare(profile.nickname)}
                />
              }
            />
          ) : (
            <ProfileEmptyCard onPressCreate={onPressCreateProfile} />
          )}
        </View>

        <FolderTabBar
          tabs={TABS}
          value={tab}
          variant="outlined"
          onChange={handlePressTab}
          onLayout={onTabBarLayout}
        />

        <View style={S.sections} onLayout={onSectionsLayout}>
          <View onLayout={onSectionLayout('portfolio')}>
            <PortfolioSection
              items={profile ? portfolioItems : []}
              // 보이는 카드 수와 항상 같게 목록에서 세요
              count={profile ? portfolioItems.length : 0}
              // 프로필이 없으면 포트폴리오도 없어서 목록 상태와 상관없이 빈 상태를 보여줘요
              status={profile ? portfolioStatus : 'ready'}
              onRetry={onRetryPortfolio}
              emptyMessage={
                profile
                  ? '아직 등록한 포트폴리오가 없어요'
                  : '프로필을 먼저 생성하고 포트폴리오를 추가해 주세요'
              }
              onPressEdit={profile ? onPressEditPortfolio : undefined}
              onPressItem={onPressPortfolio}
            />
          </View>
          <View onLayout={onSectionLayout('activity')}>
            <ActivityHistorySection
              items={profile ? activityHistories : []}
              // 프로필이 없으면 활동 이력도 없어서 목록 상태와 상관없이 빈 상태를 보여줘요
              status={profile ? activityStatus : 'ready'}
              onRetry={onRetryActivity}
              emptyMessage={
                profile
                  ? '아직 등록한 활동 이력이 없어요'
                  : '프로필을 먼저 생성하고 활동 이력을 추가해 주세요'
              }
              onPressAdd={profile ? onPressAddActivity : undefined}
              onPressItem={onPressActivity}
            />
          </View>
          <View onLayout={onSectionLayout('scrap')}>
            <ScrapSection scraps={scraps} summary={summary} onPressScrap={onPressScrap} />
          </View>
        </View>
      </ScrollView>
      {toast && <Toast {...toast} />}
    </View>
  );
}

const S = StyleSheet.create({
  // 홈의 온보딩 보기 버튼과 같은 모양 (개발용)
  devButtonRow: {
    alignItems: 'flex-end',
    paddingHorizontal: space[4],
    backgroundColor: color.surface,
  },
  devButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: space[3],
  },
  devButtonPressed: {
    opacity: 0.65,
  },
  devButtonText: {
    ...text.meta,
    color: color.brandStrong,
    backgroundColor: color.brandTint,
    borderRadius: radius.full,
    paddingHorizontal: space[2.5],
    paddingVertical: space[1.5],
    overflow: 'hidden',
  },
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  content: {
    paddingTop: space[4],
    paddingBottom: space[8],
  },
  profile: {
    paddingHorizontal: space[4],
  },
  sections: {
    paddingTop: space[4],
    paddingHorizontal: space[4],
    gap: space[8],
  },
});
