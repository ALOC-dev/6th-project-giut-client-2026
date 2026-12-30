import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

import { RecruitingTeamCard } from '@/components/team/RecruitingTeamCard';
import { DetailHeader } from '@/components/header/DetailHeader';
import { ErrorView, LoadingView, Text, Toast, type ToastProps } from '@/components/ui';
import { ContestBottomCTA } from '@/screens/contest-detail/ContestBottomCTA';
import type { Team } from '@/screens/teams';
import { color, space } from '@/theme';

type RecruitingTeamsScreenProps = {
  contestTitle?: string;
  teamCount?: number; // 서버가 준 모집 중인 팀 수. 아직 못 받았으면 undefined
  // 받은 페이지를 이어 붙인 팀 목록. 아직 못 받았으면 undefined
  teams: Team[] | undefined;
  isError: boolean; // 첫 페이지 받기에 실패했는지
  onRetry: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  loadMoreError: boolean; // 다음 페이지 받기에 실패했는지
  onLoadMore: () => void;
  onPressTeam: (team: Team) => void;
  onToggleBookmark: (team: Team) => void;
  onPressApply: (team: Team) => void;
  onCreateTeam: () => void;
  toast?: ToastProps;
};

// 공모전의 모집 중인 팀 전체보기. 카드는 공모전 상세의 모집 팀 카드와 같아요
export function RecruitingTeamsScreen({
  contestTitle,
  teamCount,
  teams,
  isError,
  onRetry,
  hasNextPage,
  isFetchingNextPage,
  loadMoreError,
  onLoadMore,
  onPressTeam,
  onToggleBookmark,
  onPressApply,
  onCreateTeam,
  toast,
}: RecruitingTeamsScreenProps) {
  return (
    <View style={S.screen}>
      <DetailHeader background="surface" />
      <View style={S.titles}>
        {contestTitle ? (
          <Text variant="caption" color="textMuted" numberOfLines={1}>
            {contestTitle}
          </Text>
        ) : null}
        <Text variant="titleXl" accessibilityRole="header">
          모집 중인 팀
          {teamCount !== undefined && (
            <Text variant="titleXl" color="brand">{` ${teamCount}팀`}</Text>
          )}
        </Text>
      </View>

      {!teams ? (
        isError ? (
          <ErrorView
            title="모집 중인 팀을 불러오지 못했어요"
            onRetry={onRetry}
            retryAccessibilityLabel="모집 중인 팀 다시 불러오기"
          />
        ) : (
          <LoadingView accessibilityLabel="모집 중인 팀 불러오는 중" />
        )
      ) : (
        <FlatList
          testID="recruiting-team-list"
          style={S.listArea}
          data={teams}
          keyExtractor={(team) => team.id}
          contentContainerStyle={S.list}
          ListEmptyComponent={
            <View style={S.empty}>
              <Text variant="bodyStrong">아직 모집 중인 팀이 없어요</Text>
              <Text variant="caption" color="textMuted">
                팀 구성하기를 눌러 팀을 만들어 보세요
              </Text>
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
                retryAccessibilityLabel="모집 중인 팀 더 불러오기"
              />
            ) : undefined
          }
          onEndReached={() => {
            // 실패한 뒤에는 끝에 머물러 있어도 실패 요청을 되풀이하지 않게, 다시 시도 버튼으로만 받아요
            if (hasNextPage && !isFetchingNextPage && !loadMoreError) onLoadMore();
          }}
          onEndReachedThreshold={0.5}
          renderItem={({ item }) => (
            <RecruitingTeamCard
              team={item}
              bookmarked={item.bookmarked ?? false}
              onPress={() => onPressTeam(item)}
              onPressBookmark={() => onToggleBookmark(item)}
              onPressApply={() => onPressApply(item)}
            />
          )}
        />
      )}

      <ContestBottomCTA label="팀 구성하기" onPress={onCreateTeam} />
      {toast && <Toast {...toast} />}
    </View>
  );
}

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  titles: {
    gap: space[1],
    paddingHorizontal: space[5],
    paddingTop: space[2],
    paddingBottom: space[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.line,
  },
  listArea: {
    backgroundColor: color.surfaceSunken,
  },
  list: {
    gap: space[3],
    padding: space[4],
  },
  empty: {
    alignItems: 'center',
    gap: space[1],
    paddingVertical: space[8],
  },
  footer: {
    paddingVertical: space[4],
  },
});
