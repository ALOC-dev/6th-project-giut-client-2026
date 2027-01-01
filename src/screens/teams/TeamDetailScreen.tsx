import type { ReactNode } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';

import { DetailHeader } from '@/components/header/DetailHeader';
import { ErrorView, LoadingView, Text, Toast, type ToastProps } from '@/components/ui';
import { color, space } from '@/theme';

import { TeamActivitySection } from './TeamActivitySection';
import { TeamInfoSection } from './TeamInfoSection';
import { TeamIntroSection } from './TeamIntroSection';
import { TeamInvitationCard, type TeamInvitationInfo } from './TeamInvitationCard';
import { TeamMemberSection } from './TeamMemberSection';
import { TeamTicket } from './TeamTicket';
import { isTeamClosed, type Team } from './team';

type TeamDetailScreenProps = {
  team: Team;
  contestTitle?: string;
  contestDeleted?: boolean; // 팀이 속한 공모전이 지워졌는지
  onPressContest?: () => void;
  onPressBookmark: () => void;
  toast?: ToastProps;
  bottomBar?: ReactNode;
  invitation?: TeamInvitationInfo; // 이 팀이 나에게 보낸 대기 중인 합류 제안
};

export function TeamDetailScreen({
  team,
  contestTitle,
  contestDeleted = false,
  onPressContest,
  onPressBookmark,
  toast,
  bottomBar,
  invitation,
}: TeamDetailScreenProps) {
  const handleShare = () => {
    const message = [team.name, contestTitle].filter(Boolean).join('\n');
    Share.share({ message }).catch(() => {});
  };

  return (
    <View style={S.screen}>
      <DetailHeader
        bookmarked={team.bookmarked ?? false}
        onPressBookmark={onPressBookmark}
        onPressShare={handleShare}
      />

      <ScrollView contentContainerStyle={S.content}>
        {invitation ? (
          <View style={S.invitation}>
            <TeamInvitationCard {...invitation} />
          </View>
        ) : null}
        <TeamTicket closed={isTeamClosed(team)}>
          <TeamInfoSection
            team={team}
            contestTitle={contestTitle}
            contestDeleted={contestDeleted}
            onPressContest={onPressContest}
          />
          <TeamMemberSection team={team} />
          <TeamIntroSection description={team.description} />
          <TeamActivitySection team={team} />
        </TeamTicket>
      </ScrollView>

      {bottomBar}
      {toast && <Toast {...toast} />}
    </View>
  );
}

export function TeamNotFoundScreen() {
  return (
    <View style={S.screen}>
      <DetailHeader />
      <View style={S.notFound}>
        <Text variant="titleLg">존재하지 않는 팀이에요.</Text>
      </View>
    </View>
  );
}

export function TeamDetailLoadingScreen() {
  return (
    <View style={S.screen}>
      <DetailHeader />
      <LoadingView accessibilityLabel="팀 정보를 불러오는 중" />
    </View>
  );
}

export function TeamDetailErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={S.screen}>
      <DetailHeader />
      <ErrorView title="팀 정보를 불러오지 못했어요" onRetry={onRetry} />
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
  // 팀 티켓과 같은 좌우 여백이에요
  invitation: {
    marginHorizontal: space[4],
    marginBottom: space[3],
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
