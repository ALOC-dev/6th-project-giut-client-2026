import { useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { DetailHeader } from '@/components/header/DetailHeader';
import { ProfileCard } from '@/components/profile/ProfileCard';
import { FolderTabBar } from '@/components/tabs/FolderTabBar';
import { ErrorView, Toast, useToast } from '@/components/ui';
import { getShareProfileErrorMessage } from '@/hooks/useShareProfile';
import {
  ActivityHistorySection,
  PortfolioSection,
  useSectionTabs,
  type PortfolioItem,
} from '@/screens/mypage';
import { ProposeTeamSheet } from '@/screens/team-propose';
import { color, space } from '@/theme';

import { ProfileMoreMenu } from './ProfileMoreMenu';
import type { PublicProfileDetail } from './publicProfile';
import { UserProfileActions } from './UserProfileActions';

type UserProfileTab = 'portfolio' | 'activity';

// 화면에 나오는 순서
const TABS: readonly { key: UserProfileTab; label: string }[] = [
  { key: 'portfolio', label: '포트폴리오' },
  { key: 'activity', label: '활동 이력' },
];
const TAB_KEYS = TABS.map(({ key }) => key);

type UserProfileScreenProps = {
  userId: number;
  detail: PublicProfileDetail;
  // 추천하기, 추천 취소. 화면은 detail의 추천 상태를 그대로 보여주고, 실패하면 던져요
  onPressRecommend: () => Promise<void>;
  // 차단. 화면이 확인 창을 먼저 띄우고, 실패하면 던져요 (성공 후 이동은 라우트가 해요)
  onPressBlock: () => Promise<void>;
  // 공유 링크를 만들고 공유 창을 열어요. 링크를 못 만들면 던져요
  onPressShare: () => Promise<void>;
  onPressReport: () => void;
  onPressMessage: () => Promise<void>;
  onPressPortfolio: (item: PortfolioItem) => void;
};

export function UserProfileScreen({
  userId,
  detail,
  onPressRecommend,
  onPressBlock,
  onPressShare,
  onPressReport,
  onPressMessage,
  onPressPortfolio,
}: UserProfileScreenProps) {
  const { profile } = detail;
  const toast = useToast();
  const [messageLoading, setMessageLoading] = useState(false);
  const messagePending = useRef(false);
  const handlePressMessage = async () => {
    if (messagePending.current) return;
    messagePending.current = true;
    setMessageLoading(true);
    try {
      await onPressMessage();
    } catch {
      toast.show('채팅방을 열지 못했어요');
    } finally {
      messagePending.current = false;
      setMessageLoading(false);
    }
  };

  const [menuOpen, setMenuOpen] = useState(false);

  // 팀 제안 시트. 처음 열 때 만들고, 열 때마다 번호를 바꿔 고른 값을 새로 시작해요
  const [proposeOpen, setProposeOpen] = useState(false);
  const [proposeCount, setProposeCount] = useState(0);
  const openPropose = () => {
    setProposeCount((count) => count + 1);
    setProposeOpen(true);
  };

  const handlePressShare = async () => {
    try {
      await onPressShare();
    } catch (error) {
      toast.show(getShareProfileErrorMessage(error));
    }
  };

  // 차단 요청 중에는 메뉴에서 다시 눌러도 무시해요. 성공하면 화면을 떠나니까 실패했을 때만 풀어요
  const blockPending = useRef(false);
  const block = async () => {
    if (blockPending.current) return;
    blockPending.current = true;
    try {
      await onPressBlock();
    } catch {
      blockPending.current = false;
      toast.show('차단하지 못했어요');
    }
  };

  const handlePressBlock = () => {
    if (blockPending.current) return;
    Alert.alert(
      `${detail.nickname}님을 차단할까요?`,
      '차단하면 서로의 프로필을 볼 수 없고 추천도 할 수 없어요.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '차단',
          style: 'destructive',
          onPress: () => void block(),
        },
      ],
    );
  };

  // 요청 중에 다시 누르면 무시해요. 누르자마자 바뀐 모양은 저장소에서 바로 보여줘요
  const recommendPending = useRef(false);
  const handlePressRecommend = async () => {
    if (recommendPending.current) return;
    recommendPending.current = true;
    const wasRecommended = detail.recommended;
    try {
      await onPressRecommend();
    } catch {
      toast.show(wasRecommended ? '추천을 취소하지 못했어요' : '추천하지 못했어요');
    } finally {
      recommendPending.current = false;
    }
  };

  const {
    tab,
    handlePressTab,
    scrollRef,
    scrollProps,
    onTabBarLayout,
    onSectionsLayout,
    onSectionLayout,
  } = useSectionTabs(TAB_KEYS, space[4]);

  return (
    <View style={S.screen}>
      <DetailHeader
        background="surface"
        recommended={detail.recommended}
        onPressRecommend={() => void handlePressRecommend()}
        onPressMore={() => setMenuOpen(true)}
      />
      <ProfileMoreMenu
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        onPressShare={() => void handlePressShare()}
        onPressBlock={handlePressBlock}
        onPressReport={onPressReport}
      />

      {/* stickyHeaderIndices가 순서를 세기 때문에 [프로필, 탭, 구역들] 순서를 지켜요 */}
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={S.content}
        stickyHeaderIndices={[1]}
        {...scrollProps}
      >
        <View style={S.profile}>
          <ProfileCard
            profile={profile}
            recommendationCount={detail.recommendationCount}
            collaborationCount={detail.collaborationCount}
            actions={
              <UserProfileActions
                onPressPropose={openPropose}
                onPressMessage={handlePressMessage}
                messageLoading={messageLoading}
              />
            }
          />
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
              items={profile.portfolioItems}
              count={profile.portfolioItems.length}
              emptyMessage="아직 공개한 포트폴리오가 없어요"
              onPressItem={onPressPortfolio}
            />
          </View>
          <View onLayout={onSectionLayout('activity')}>
            <ActivityHistorySection
              items={profile.activityHistories}
              emptyMessage="아직 등록한 활동 이력이 없어요"
            />
          </View>
        </View>
      </ScrollView>

      {proposeCount > 0 ? (
        <ProposeTeamSheet
          key={proposeCount}
          visible={proposeOpen}
          onClose={() => setProposeOpen(false)}
          inviteeUserId={userId}
          nickname={detail.nickname}
          targetRoleCodes={profile.roles.map((item) => item.code)}
          onSent={() => {
            setProposeOpen(false);
            toast.show(`${detail.nickname}님에게 제안을 보냈어요`);
          }}
        />
      ) : null}

      <Toast {...toast.props} />
    </View>
  );
}

export function UserProfileNotFoundScreen() {
  return (
    <View style={S.screen}>
      {/* 다시 시도해도 같아서 버튼 없이 안내만 하고, 위 헤더로 돌아가요 */}
      {/* 안내는 다른 오류 화면처럼 화면 전체의 가운데에 두고, 헤더는 그 위에 겹쳐 띄워요 */}
      <ErrorView title="존재하지 않는 프로필이에요" body="삭제됐거나 볼 수 없는 프로필이에요." />
      <View style={S.notFoundHeader}>
        <DetailHeader background="surface" />
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  notFoundHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  content: {
    paddingTop: space[2],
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
