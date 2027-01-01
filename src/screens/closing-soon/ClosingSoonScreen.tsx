import { router } from 'expo-router';
import { ActivityIndicator, FlatList, View } from 'react-native';

import { DetailHeader } from '@/components/header/DetailHeader';
import { AnimatedBookmarkIcon, LockedBookmarkIcon, EyeIcon, TeamIcon } from '@/components/icons';
import { ErrorView, LoadingView, Press, Text, Toast, type ToastProps } from '@/components/ui';
import type { Contest } from '@/screens/contests/contest';
import { color } from '@/theme';
import { formatShortDate, toLocalIsoDate } from '@/utils/date';

import { S } from './ClosingSoonScreen.styles';
import {
  formatClosingSoonPeriod,
  groupByDeadline,
  toTimelineRows,
  type TimelineRow,
} from './closingSoon';
import { DatePin } from './DatePin';
import { useToday } from './useToday';

type ClosingSoonScreenProps = {
  // 지금부터 7일 안에 마감되는 공모전 (받은 페이지를 이어 붙인 것). 아직 못 받았으면 undefined
  contests: Contest[] | undefined;
  total: number; // 전체 개수 (아직 안 받은 페이지 포함)
  scrappedIds: ReadonlySet<string>;
  isError: boolean; // 첫 페이지 받기에 실패했는지
  onRetry: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  // 다음 페이지 받기에 실패했는지. 실패하면 끝에 닿아도 자동으로 다시 받지 않고 다시 시도 버튼을 보여줘요
  loadMoreError: boolean;
  onLoadMore: () => void;
  onToggleScrap?: (contest: Contest) => void; // 없으면 스크랩 수만 보여줘요
  scrapLocked?: boolean; // 학생 인증 전이면 북마크에 자물쇠를 붙여요
  toast?: ToastProps; // 스크랩 실패 안내
};

// 마감 임박 더보기. 일주일 내 마감되는 공모전을 마감일별 타임라인으로 보여줘요
export function ClosingSoonScreen({
  contests,
  total,
  scrappedIds,
  isError,
  onRetry,
  hasNextPage,
  isFetchingNextPage,
  loadMoreError,
  onLoadMore,
  onToggleScrap,
  scrapLocked = false,
  toast,
}: ClosingSoonScreenProps) {
  // 자정을 넘기면 "오늘 마감"과 기간을 새 날짜로 다시 그려요
  const now = useToday();

  if (!contests) {
    return (
      <View style={S.screen}>
        <DetailHeader background="surface" />
        {isError ? (
          <ErrorView
            title="마감 임박 공모전을 불러오지 못했어요"
            onRetry={onRetry}
            retryAccessibilityLabel="마감 임박 공모전 다시 불러오기"
          />
        ) : (
          <LoadingView accessibilityLabel="마감 임박 공모전 불러오는 중" />
        )}
      </View>
    );
  }

  const today = toLocalIsoDate(now);
  const groups = groupByDeadline(contests, today);
  const rows = toTimelineRows(groups);

  return (
    <View style={S.screen}>
      <DetailHeader background="surface" />
      <FlatList
        data={rows}
        keyExtractor={(row) => row.contest.id}
        testID="closing-soon-list"
        contentContainerStyle={S.list}
        ListHeaderComponent={
          <View style={S.heading}>
            <Text variant="caption" color="textMuted">
              {formatClosingSoonPeriod(groups, now)}
            </Text>
            <Text variant="titleXl" accessibilityRole="header">
              {'일주일 내에 마감되는\n공모전 '}
              <Text variant="titleXl" color="brand">
                {total}건
              </Text>
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={S.empty}>
            <Text variant="titleSm">일주일 내 마감되는 공고가 없어요</Text>
            <Text color="textMuted">다른 공모전을 둘러볼까요?</Text>
          </View>
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <View style={S.footer}>
              <ActivityIndicator color={color.brand} accessibilityLabel="더 불러오는 중" />
            </View>
          ) : loadMoreError ? (
            <ErrorView
              variant="section"
              title="더 불러오지 못했어요"
              onRetry={onLoadMore}
              retryAccessibilityLabel="마감 임박 공모전 더 불러오기"
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          <TimelineItem
            row={item}
            scrapped={scrappedIds.has(item.contest.id)}
            onToggleScrap={onToggleScrap}
            scrapLocked={scrapLocked}
          />
        )}
        onEndReached={() => {
          // 실패한 뒤에는 끝에 머물러 있어도 실패 요청을 되풀이하지 않게, 다시 시도 버튼으로만 받아요
          if (hasNextPage && !isFetchingNextPage && !loadMoreError) onLoadMore();
        }}
        onEndReachedThreshold={0.5}
      />
      {toast && <Toast {...toast} />}
    </View>
  );
}

function TimelineItem({
  row: { contest, date, isToday, firstOfDate },
  scrapped,
  onToggleScrap,
  scrapLocked,
}: {
  row: TimelineRow;
  scrapped: boolean;
  onToggleScrap?: (contest: Contest) => void;
  scrapLocked: boolean;
}) {
  return (
    <View style={S.row}>
      <View style={S.timeline}>
        <View style={S.dashedLine} />
        {firstOfDate && <DatePin date={date} isToday={isToday} />}
      </View>

      <View style={S.cardColumn}>
        {firstOfDate && isToday && (
          <Text variant="meta" color="brand" style={S.todayLabel}>
            오늘 마감
          </Text>
        )}
        {/* 스크랩 버튼을 카드 버튼 안에 넣지 않고 옆에 둬요
            카드 버튼 안에 있으면 스크린리더가 카드를 한 덩어리로 읽어서 스크랩 버튼에 따로 갈 수 없어요 */}
        <View style={S.card}>
          <Press
            onPress={() => router.push({ pathname: '/contest/[id]', params: { id: contest.id } })}
            accessibilityRole="button"
            accessibilityLabel={[
              contest.title,
              contest.org,
              isToday ? '오늘 마감' : `${formatShortDate(date)} 마감`,
              `${contest.teamCount}팀`,
              `조회 ${contest.views.toLocaleString()}`,
            ].join(', ')}
            style={S.cardPress}
          >
            <View style={S.cardBody}>
              <Text variant="meta" color="textSecondary" numberOfLines={1}>
                {contest.org}
              </Text>
              <Text variant="titleSm" numberOfLines={2}>
                {contest.title}
              </Text>
              <View style={S.metaRow}>
                <View style={S.meta}>
                  <TeamIcon color={color.textMuted} />
                  <Text variant="meta" color="textMuted">
                    {contest.teamCount} 팀
                  </Text>
                </View>
                <View style={S.meta}>
                  <EyeIcon />
                  <Text variant="meta" color="textMuted">
                    {contest.views.toLocaleString()}
                  </Text>
                </View>
              </View>
            </View>
          </Press>

          <ScrapCount
            scrapped={scrapped}
            locked={scrapLocked}
            count={contest.scraps}
            onPress={onToggleScrap && (() => onToggleScrap(contest))}
          />
        </View>
      </View>
    </View>
  );
}

function ScrapCount({
  scrapped,
  locked,
  count,
  onPress,
}: {
  scrapped: boolean;
  locked: boolean;
  count: number;
  onPress?: () => void;
}) {
  const content = (
    <>
      {locked ? <LockedBookmarkIcon /> : <AnimatedBookmarkIcon saved={scrapped} />}
      <Text variant="meta" color="textFaint">
        {count.toLocaleString()}
      </Text>
    </>
  );
  if (!onPress) {
    return (
      <View style={S.scrap} accessible accessibilityLabel={`스크랩 ${count.toLocaleString()}`}>
        {content}
      </View>
    );
  }
  return (
    <Press
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={locked ? '스크랩, 학생 인증 필요' : scrapped ? '스크랩 해제' : '스크랩'}
      accessibilityState={{ selected: scrapped }}
      style={S.scrap}
    >
      {content}
    </Press>
  );
}
