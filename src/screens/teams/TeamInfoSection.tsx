import { ArrowRightIcon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import { Press, Text } from '@/components/ui';
import { color, radius, space } from '@/theme';
import { formatDday, formatMonthDay, formatShortDate, formatWeekday } from '@/utils/date';

import { isTeamClosed, type Team } from './team';

type TeamInfoSectionProps = {
  team: Team;
  contestTitle?: string;
  contestDeleted?: boolean; // 공모전이 지워졌으면 제목 대신 안내를, 마감 칸에는 '-'를 보여줘요
  onPressContest?: () => void; // 공모전 제목을 누르면 공모전 상세로 가요 (지워진 공모전은 누를 수 없어요)
};

export function TeamInfoSection({
  team,
  contestTitle,
  contestDeleted = false,
  onPressContest,
}: TeamInfoSectionProps) {
  const closed = isTeamClosed(team);
  // 오른쪽 칸은 팀이 속한 공모전의 접수 마감일이에요. 팀 모집 마감은 위의 배지로 보여줘요
  const deadline = contestDeleted ? null : team.contestDeadline;
  const title = contestDeleted ? '삭제된 공모전이에요' : contestTitle;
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
        {title &&
          (onPressContest && !contestDeleted ? (
            <Press
              onPress={onPressContest}
              hitSlop={CONTEST_HIT_SLOP}
              scaleOnPress={false}
              accessibilityRole="link"
              accessibilityLabel={`${title} 공모전 보기`}
            >
              <Text variant="caption" color="textMuted" numberOfLines={1}>
                {title}
              </Text>
            </Press>
          ) : (
            <Text variant="caption" color="textMuted" numberOfLines={1}>
              {title}
            </Text>
          ))}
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
            contestDeleted
              ? '공모전 마감 정보 없음'
              : deadline
                ? `공모전 마감 ${formatShortDate(deadline)}, ${dday}`
                : '공모전 마감 상시'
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
            <Text variant="titleLg">{contestDeleted ? '-' : '상시'}</Text>
          )}
        </View>
      </View>
    </View>
  );
}

// 제목 글씨가 작아서 위아래로 누를 자리를 넓혀요
const CONTEST_HIT_SLOP = { top: 12, bottom: 12, left: 8, right: 8 };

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
