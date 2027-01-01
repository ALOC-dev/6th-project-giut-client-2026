import { LockKeyIcon } from 'phosphor-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  Share,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';

import { DetailHeader } from '@/components/header/DetailHeader';
import { FolderTabBar } from '@/components/tabs/FolderTabBar';
import { ErrorView, LoadingView, Text, Toast, type ToastProps } from '@/components/ui';
import type { ContestDetailView } from '@/screens/contests/contestDetail';
import type { Team } from '@/screens/teams';
import { color, space } from '@/theme';
import { openExternalUrl } from '@/utils/link';
import { openStudentVerify, showVerifyRequired } from '@/verification';

import { ContestBottomCTA } from './ContestBottomCTA';
import { ContestDescription } from './ContestDescription';
import { ContestDetailPanel, ContestDetailSection } from './ContestDetailTabs';
import { ContestInfoCard } from './ContestInfoCard';
import { RecruitingTeamList } from './RecruitingTeamList';

type DetailTab = 'detail' | 'teams';

// 도착 신호를 못 받았을 때 점프를 강제로 끝내는 시간
const JUMP_FALLBACK_MS = 1000;
// 도착으로 볼 오차(px). 플랫폼마다 소수점 처리가 달라요
const ARRIVE_TOLERANCE = 2;

type ContestDetailScreenProps = {
  contest: ContestDetailView;
  teams: Team[];
  teamCount?: number;
  teamsStatus?: 'loading' | 'error' | 'ready';
  onRetryTeams?: () => void;
  onToggleTeamBookmark: (team: Team) => void;
  onApplyOwnTeam: () => void;
  bookmarked: boolean;
  scrapCount: number;
  toast?: ToastProps;
  onToggleBookmark: () => void;
  onCreateTeam: () => void;
  onPressAllTeams: () => void; // 모집 중인 팀 전체보기
  verificationLocked?: boolean; // 학생 인증 전이면 스크랩과 팀 기능을 잠가요
};

// 공모전 상세 화면 (데이터는 라우트 파일 app/contest/[id].tsx에서 받아와요)
export function ContestDetailScreen({
  contest,
  teams,
  teamCount = teams.length,
  teamsStatus = 'ready',
  onRetryTeams,
  onToggleTeamBookmark,
  onApplyOwnTeam,
  bookmarked,
  scrapCount,
  toast,
  onToggleBookmark,
  onCreateTeam,
  onPressAllTeams,
  verificationLocked = false,
}: ContestDetailScreenProps) {
  const [tab, setTab] = useState<DetailTab>('detail');

  const scrollRef = useRef<ScrollViewInstance>(null);
  const tabBarHeight = useRef(0);
  const panelY = useRef(0);
  const teamsY = useRef(0);
  const viewportHeight = useRef(0);
  const contentHeight = useRef(0);
  const scrollY = useRef(0);

  // 탭을 눌러 이동하는 중에는 스크롤 위치로 탭을 바꾸지 않아요 (깜빡임 방지)
  const jumpTarget = useRef<number | null>(null);
  const jumpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const endJump = () => {
    if (jumpTimer.current) clearTimeout(jumpTimer.current);
    jumpTimer.current = null;
    jumpTarget.current = null;
  };

  useEffect(() => endJump, []);

  // 개인 참가는 팀 모집이 없어서 탭 없이 상세 내용만
  const isTeamable = contest.participationType !== 'individual';

  const scrollYOf = (key: DetailTab) =>
    key === 'detail'
      ? panelY.current - tabBarHeight.current
      : panelY.current + teamsY.current - tabBarHeight.current;

  const handlePressTab = (key: DetailTab) => {
    if (verificationLocked) {
      if (key === 'teams') showVerifyRequired();
      return;
    }
    setTab(key);

    // 위치를 재기 전이면 이동하지 않아요
    const isMeasured = tabBarHeight.current > 0 && panelY.current > 0 && teamsY.current > 0;
    if (!isMeasured) return;

    // 내용이 짧으면 갈 수 있는 최대 위치까지만
    const maxY = Math.max(contentHeight.current - viewportHeight.current, 0);
    const target = Math.min(Math.max(scrollYOf(key), 0), maxY);
    if (Math.abs(scrollY.current - target) < ARRIVE_TOLERANCE) return;

    // 이전 타이머가 이번 점프를 먼저 풀지 않도록
    endJump();
    jumpTarget.current = target;
    jumpTimer.current = setTimeout(endJump, JUMP_FALLBACK_MS);
    scrollRef.current?.scrollTo({ y: target, animated: true });
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    const y = contentOffset.y;
    scrollY.current = y;

    if (jumpTarget.current !== null) {
      if (Math.abs(y - jumpTarget.current) < ARRIVE_TOLERANCE) endJump();
      else return;
    }

    // 팀 영역이 짧아도 맨 아래에 닿으면 팀 탭으로
    const isAtBottom = y + layoutMeasurement.height >= contentSize.height - 1;
    const next: DetailTab = y >= scrollYOf('teams') - 1 || isAtBottom ? 'teams' : 'detail';
    setTab((prev) => (prev === next ? prev : next));
  };

  const handleShare = () => {
    const message = [contest.title, contest.sourceUrl].filter(Boolean).join('\n');
    Share.share({ message }).catch(() => {});
  };

  return (
    <View style={S.screen}>
      <DetailHeader
        bookmarked={bookmarked}
        bookmarkLocked={verificationLocked}
        bookmarkCount={scrapCount}
        onPressBookmark={verificationLocked ? showVerifyRequired : onToggleBookmark}
        onPressShare={handleShare}
      />

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={S.content}
        stickyHeaderIndices={isTeamable ? [1] : undefined}
        onScroll={isTeamable && !verificationLocked ? handleScroll : undefined}
        scrollEventThrottle={16}
        onScrollBeginDrag={endJump}
        onMomentumScrollEnd={endJump}
        onLayout={(e) => {
          viewportHeight.current = e.nativeEvent.layout.height;
        }}
        onContentSizeChange={(_, height) => {
          contentHeight.current = height;
        }}
      >
        <ContestInfoCard contest={contest} />

        {isTeamable && (
          <FolderTabBar<DetailTab>
            tabs={[
              { key: 'detail', label: '상세 내용' },
              verificationLocked
                ? { key: 'teams', label: '모집 중인 팀', locked: true }
                : { key: 'teams', label: '모집 중인 팀', count: teamCount },
            ]}
            value={verificationLocked ? 'detail' : tab}
            onChange={handlePressTab}
            onLayout={(e) => {
              tabBarHeight.current = e.nativeEvent.layout.height;
            }}
          />
        )}

        {isTeamable ? (
          <ContestDetailPanel
            joinLeftTab={verificationLocked || tab === 'detail'}
            onLayout={(e) => {
              panelY.current = e.nativeEvent.layout.y;
            }}
          >
            <ContestDetailSection>
              <ContestDescription
                description={contest.description}
                sourceName={contest.sourceName}
              />
            </ContestDetailSection>
            {!verificationLocked && (
              <ContestDetailSection
                title="모집 중인 팀"
                count={teamCount}
                onPressMore={teams.length > 0 ? onPressAllTeams : undefined}
                onLayout={(e) => {
                  teamsY.current = e.nativeEvent.layout.y;
                }}
              >
                {teamsStatus === 'loading' ? (
                  <LoadingView variant="section" accessibilityLabel="모집 중인 팀 불러오는 중" />
                ) : teamsStatus === 'error' ? (
                  <ErrorView
                    variant="section"
                    title="모집 중인 팀을 불러오지 못했어요"
                    onRetry={onRetryTeams}
                    retryAccessibilityLabel="모집 중인 팀 다시 불러오기"
                  />
                ) : (
                  <RecruitingTeamList
                    teams={teams}
                    onToggleBookmark={onToggleTeamBookmark}
                    onApplyOwnTeam={onApplyOwnTeam}
                  />
                )}
              </ContestDetailSection>
            )}
          </ContestDetailPanel>
        ) : (
          <ContestDetailPanel title="상세 내용">
            <ContestDescription description={contest.description} sourceName={contest.sourceName} />
          </ContestDetailPanel>
        )}
      </ScrollView>

      {isTeamable && verificationLocked ? (
        <ContestBottomCTA
          label="학생 인증하고 팀 구성하기"
          left={<LockKeyIcon size={18} color={color.surface} weight="bold" />}
          onPress={openStudentVerify}
        />
      ) : isTeamable ? (
        <ContestBottomCTA label="팀 구성하기" onPress={onCreateTeam} />
      ) : (
        <ContestBottomCTA
          label="원문에서 신청하기 ↗"
          onPress={() => openExternalUrl(contest.sourceUrl)}
        />
      )}

      {toast && <Toast {...toast} />}
    </View>
  );
}

export function ContestNotFoundScreen() {
  return (
    <View style={S.screen}>
      <DetailHeader />
      <View style={S.notFound}>
        <Text variant="titleLg">존재하지 않는 공모전이에요.</Text>
      </View>
    </View>
  );
}

export function ContestDetailLoadingScreen() {
  return (
    <View style={S.screen}>
      <DetailHeader />
      <LoadingView accessibilityLabel="공모전 정보를 불러오는 중" />
    </View>
  );
}

export function ContestDetailErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={S.screen}>
      <DetailHeader />
      <ErrorView title="공모전 정보를 불러오지 못했어요" onRetry={onRetry} />
    </View>
  );
}

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surfaceSunken,
  },
  content: {
    paddingTop: space[2],
    paddingBottom: space[8],
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
