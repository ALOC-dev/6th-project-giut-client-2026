import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

import { ContestCard } from '@/components/contests/ContestCard';
import { DetailHeader } from '@/components/header/DetailHeader';
import { ErrorView, LoadingView, Text } from '@/components/ui';
import type { Contest } from '@/screens/contests/contest';
import { color, radius, space } from '@/theme';

type RecommendationScreenProps = {
  userName?: string; // 프로필이 없으면 undefined
  // 추천 순서대로 받은 페이지를 이어 붙인 것. 아직 못 받았으면 undefined
  contests: Contest[] | undefined;
  isError: boolean; // 첫 페이지 받기에 실패했는지
  onRetry: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  loadMoreError: boolean; // 다음 페이지 받기에 실패했는지
  onLoadMore: () => void;
  onPressContest: (contest: Contest) => void;
};

// 추천 공모전 더보기. 홈 추천 섹션의 전체 목록이에요
export function RecommendationScreen({
  userName,
  contests,
  isError,
  onRetry,
  hasNextPage,
  isFetchingNextPage,
  loadMoreError,
  onLoadMore,
  onPressContest,
}: RecommendationScreenProps) {
  // TODO: 스크랩 API 연결 전까지 홈 추천 섹션처럼 화면 안에서만 저장 상태를 기억해요
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const displayedContests = useMemo(
    () =>
      (contests ?? []).map((contest) =>
        savedIds.has(contest.id) ? { ...contest, scraps: contest.scraps + 1 } : contest,
      ),
    [contests, savedIds],
  );

  // ContestCard가 memo라서 함수를 useCallback으로 고정해요
  const toggleSave = useCallback((contest: Contest) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(contest.id)) next.delete(contest.id);
      else next.add(contest.id);
      return next;
    });
  }, []);

  // 처음 받는 중이거나 실패했을 때 (마감 임박 더보기와 같은 방식)
  if (!contests) {
    return (
      <View style={S.screen}>
        <DetailHeader background="surface" />
        {isError ? (
          <ErrorView
            title="추천 공모전을 불러오지 못했어요"
            onRetry={onRetry}
            retryAccessibilityLabel="추천 공모전 다시 불러오기"
          />
        ) : (
          <LoadingView accessibilityLabel="추천 공모전 불러오는 중" />
        )}
      </View>
    );
  }

  return (
    <View style={S.screen}>
      <DetailHeader background="surface" />
      <FlatList
        testID="recommendation-list"
        data={displayedContests}
        keyExtractor={(contest) => contest.id}
        contentContainerStyle={S.list}
        ListHeaderComponent={
          <Text variant="titleXl" accessibilityRole="header" style={S.title}>
            {userName ? `${userName}님을 위한\n추천 공모전` : '추천 공모전'}
          </Text>
        }
        ListEmptyComponent={
          <View style={S.empty}>
            <Text color="textMuted">
              {userName ? `${userName}님을 위한 공모전이 아직 없어요` : '추천 공모전이 아직 없어요'}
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
              retryAccessibilityLabel="추천 공모전 더 불러오기"
            />
          ) : undefined
        }
        onEndReached={() => {
          // 실패한 뒤에는 끝에 머물러 있어도 실패 요청을 되풀이하지 않게, 다시 시도 버튼으로만 받아요
          if (hasNextPage && !isFetchingNextPage && !loadMoreError) onLoadMore();
        }}
        onEndReachedThreshold={0.5}
        // 시안처럼 공모전마다 테두리가 있는 카드로 감싸요
        renderItem={({ item, index }) => (
          <View style={S.card}>
            <ContestCard
              contest={item}
              index={index}
              saved={savedIds.has(item.id)}
              onPress={onPressContest}
              onToggleSave={toggleSave}
            />
          </View>
        )}
      />
    </View>
  );
}

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  list: {
    paddingHorizontal: space[4],
    paddingBottom: space[8],
    gap: space[3],
  },
  title: {
    paddingHorizontal: space[1],
    paddingTop: space[2],
    paddingBottom: space[3],
  },
  card: {
    borderWidth: 1,
    borderColor: color.lineSoft,
    borderRadius: radius.card,
    borderCurve: 'continuous',
    backgroundColor: color.surface,
    overflow: 'hidden',
  },
  empty: {
    paddingVertical: space[8],
    alignItems: 'center',
  },
  footer: {
    paddingVertical: space[4],
  },
});
