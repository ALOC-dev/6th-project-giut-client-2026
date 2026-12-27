import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { RecruitingTeamCard } from '@/components/team/RecruitingTeamCard';
import { Text } from '@/components/ui';
import { space } from '@/theme';
import type { Team } from '@/screens/teams';

type RecruitingTeamListProps = {
  teams: Team[];
  onToggleBookmark: (team: Team) => void;
  onApplyOwnTeam: () => void;
};

export function RecruitingTeamList({
  teams,
  onToggleBookmark,
  onApplyOwnTeam,
}: RecruitingTeamListProps) {
  const goTeam = (teamId: string) =>
    router.push({ pathname: '/team/[id]', params: { id: teamId } });

  const goApply = (team: Team) => {
    if (team.isMine) {
      onApplyOwnTeam();
      return;
    }
    router.push({ pathname: '/team/[id]/apply', params: { id: team.id } });
  };

  if (teams.length === 0) {
    return (
      <View style={S.empty}>
        <Text variant="bodyStrong">아직 모집 중인 팀이 없어요</Text>
        <Text variant="caption" color="textMuted">
          팀 구성하기를 눌러 팀을 만들어 보세요
        </Text>
      </View>
    );
  }

  return (
    <View style={S.list}>
      {teams.map((team) => (
        <RecruitingTeamCard
          key={team.id}
          team={team}
          bookmarked={team.bookmarked ?? false}
          onPress={() => goTeam(team.id)}
          onPressBookmark={() => onToggleBookmark(team)}
          onPressApply={() => goApply(team)}
        />
      ))}
    </View>
  );
}

const S = StyleSheet.create({
  empty: {
    alignItems: 'center',
    gap: space[1],
    paddingVertical: space[8],
  },
  list: {
    gap: space[3],
    padding: space[4],
  },
});
