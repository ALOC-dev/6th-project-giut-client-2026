import { useMemo, useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChevronIcon } from '@/components/icons';
import { Press, Text, Toast, useToast } from '@/components/ui';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { color, space, useMotion } from '@/theme';

import { styles } from './MyTeamScreen.styles';
import { MyTeamEmpty, MyTeamFilterEmpty, TeamFilterMenu, TeamRingCard } from './TeamCards';
import {
  VISIBLE_TEAM_LIMIT,
  matchesTeamFilter,
  teamPriority,
  type Team,
  type TeamFilter,
} from './types';

export type MyTeamScreenProps = {
  teams: Team[];
  onBrowseContests: () => void;
  renderDetail: (team: Team, showToast: (message: string) => void) => ReactNode;
  // 당겨서 새로고침. 하나라도 실패하면 isError가 true예요
  onRefresh: () => Promise<{ isError: boolean }>;
};

export function MyTeamScreen({
  teams,
  onBrowseContests,
  renderDetail,
  onRefresh,
}: MyTeamScreenProps) {
  const insets = useSafeAreaInsets();
  const { enter } = useMotion();
  const toast = useToast();
  const { refreshing, onRefresh: handleRefresh } = usePullToRefresh([onRefresh], () =>
    toast.show('새로고침하지 못했어요.'),
  );
  const [filter, setFilter] = useState<TeamFilter>('all');
  const [showAll, setShowAll] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activeTeams = useMemo(() => teams.filter((team) => team.kind !== 'ended'), [teams]);
  const filteredTeams = useMemo(
    () =>
      activeTeams
        .filter((team) => matchesTeamFilter(team, filter))
        .sort((a, b) => teamPriority(a) - teamPriority(b)),
    [activeTeams, filter],
  );

  const visibleTeams = showAll ? filteredTeams : filteredTeams.slice(0, VISIBLE_TEAM_LIMIT);
  const resolvedSelectedId = filteredTeams.some((team) => team.id === selectedId)
    ? selectedId
    : filteredTeams[0]?.id;
  // 자동으로 고른 팀도 기억해 둬요. 지원자를 처리해 순서가 바뀌어도 보던 팀이 그대로 남아요.
  if (resolvedSelectedId !== undefined && resolvedSelectedId !== selectedId) {
    setSelectedId(resolvedSelectedId);
  }
  const selectedTeam = activeTeams.find((team) => team.id === resolvedSelectedId);
  const sections = [
    {
      label: '지원 중',
      teams: visibleTeams.filter((team) => team.kind === 'pending'),
      count: filteredTeams.filter((team) => team.kind === 'pending').length,
    },
    {
      label: '참여 중',
      teams: visibleTeams.filter((team) => team.kind !== 'pending'),
      count: filteredTeams.filter((team) => team.kind !== 'pending').length,
    },
  ].filter((section) => section.teams.length > 0);

  if (activeTeams.length === 0) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={[styles.header, { marginHorizontal: space[5] }]}>
          <Text variant="titleXl">내 팀</Text>
        </View>
        <MyTeamEmpty onBrowse={onBrowseContests} />
      </View>
    );
  }

  return (
    // 상태바 여백은 스크롤 바깥에 둬요. 스크롤 안에 두면 iOS의 새로고침 표시가 상태바 뒤에서 나와 가려져요
    // (홈 탭과 같은 구조예요. progressViewOffset은 Android에만 적용돼요)
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView
        testID="my-team-scroll"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          // 다른 탭과 같은 파란 로딩 표시
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={color.brand}
            colors={[color.brand]}
          />
        }
      >
        <View style={styles.header}>
          <Text variant="titleXl">내 팀</Text>
          <TeamFilterMenu
            value={filter}
            onChange={(nextFilter) => {
              setFilter(nextFilter);
              setShowAll(false);
            }}
          />
        </View>

        {filter !== 'all' && filteredTeams.length === 0 ? (
          <MyTeamFilterEmpty filter={filter} />
        ) : null}

        <View style={styles.sections}>
          {sections.map((section) => (
            <View key={section.label} style={styles.section}>
              <Text variant="caption" color="textMuted" style={styles.sectionTitle}>
                {section.label}{' '}
                <Text variant="caption" style={styles.sectionCount}>
                  {section.count}
                </Text>
              </Text>
              {section.teams.map((team) => (
                <TeamRingCard
                  key={team.id}
                  team={team}
                  selected={team.id === resolvedSelectedId}
                  onPress={() => setSelectedId(team.id)}
                />
              ))}
            </View>
          ))}
        </View>

        {filteredTeams.length > VISIBLE_TEAM_LIMIT ? (
          <Press
            onPress={() => setShowAll((visible) => !visible)}
            accessibilityRole="button"
            accessibilityState={{ expanded: showAll }}
            style={styles.moreButton}
          >
            <Text variant="bodyStrong">
              {showAll ? '접기' : `팀 ${filteredTeams.length - VISIBLE_TEAM_LIMIT}개 더보기`}
            </Text>
            <View style={showAll && styles.chevronUp}>
              <ChevronIcon size={16} />
            </View>
          </Press>
        ) : null}

        {selectedTeam ? (
          <Animated.View key={selectedTeam.id} entering={enter.selectionFadeUp()}>
            {renderDetail(selectedTeam, toast.show)}
          </Animated.View>
        ) : null}
      </ScrollView>

      <Toast {...toast.props} bottom={space[3]} />
    </View>
  );
}
