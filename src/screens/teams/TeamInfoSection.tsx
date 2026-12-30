import { ArrowRightIcon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';
import { formatDday, formatMonthDay, formatShortDate, formatWeekday } from '@/utils/date';

import { isTeamClosed, type Team } from './team';

type TeamInfoSectionProps = {
  team: Team;
  contestTitle?: string;
};

export function TeamInfoSection({ team, contestTitle }: TeamInfoSectionProps) {
  const closed = isTeamClosed(team);
  // 오른쪽 칸은 팀이 속한 공모전의 접수 마감일이에요. 팀 모집 마감은 위의 배지로 보여줘요
  const deadline = team.contestDeadline;
  const dday = deadline ? formatDday(deadline) : null;

  return (
    <View style={S.wrap}>
      <View style={S.titles}>
        {closed && (
          <View style={S.closedBadge}>
            <Text variant="meta" color="textMuted">
              모집이 마감된 팀이에요
            </Text>
          </View>
        )}
        {contestTitle && (
          <Text variant="caption" color="textMuted" numberOfLines={1}>
            {contestTitle}
          </Text>
        )}
        <Text variant="titleXl" style={S.center}>
          {team.name}
        </Text>
      </View>

      <View style={S.row}>
        <View
          style={S.column}
          accessible
          accessibilityLabel={`현재 인원 ${team.members.length}명, 정원 ${team.capacity}명`}
        >
          <Text variant="caption" color="textMuted">
            현재 인원
          </Text>
          <Text variant="titleLg" color={closed ? 'ink' : 'brand'}>
            {team.members.length}
            <Text variant="titleMd" color="textMuted">
              {` / ${team.capacity}명`}
            </Text>
          </Text>
        </View>

        <ArrowRightIcon size={24} color={closed ? color.textDisabled : color.brand} weight="bold" />

        <View
          style={S.column}
          accessible
          accessibilityLabel={
            deadline ? `공모전 마감 ${formatShortDate(deadline)}, ${dday}` : '공모전 마감 상시'
          }
        >
          <Text variant="caption" color="textMuted">
            공모전 마감
            {dday && (
              <Text variant="caption" color={closed ? 'textMuted' : 'brand'} style={S.dday}>
                {` ${dday}`}
              </Text>
            )}
          </Text>
          {deadline ? (
            <Text variant="titleLg">
              {formatMonthDay(deadline)}
              <Text variant="titleSm" color="textFaint" style={S.weekday}>
                {` (${formatWeekday(deadline)})`}
              </Text>
            </Text>
          ) : (
            <Text variant="titleLg">상시</Text>
          )}
        </View>
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  wrap: {
    paddingHorizontal: space[5],
    paddingTop: space[6],
    paddingBottom: space[5],
    gap: space[6],
  },
  titles: {
    alignItems: 'center',
    gap: space[1],
  },
  closedBadge: {
    marginBottom: space[2],
    paddingVertical: space[1],
    paddingHorizontal: space[3],
    borderRadius: radius.full,
    backgroundColor: color.surfaceMuted,
  },
  center: {
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
  },
  column: {
    flex: 1,
    alignItems: 'center',
    gap: space[1],
  },
  weekday: {
    fontWeight: '400',
  },
  dday: {
    fontWeight: '800',
  },
});
