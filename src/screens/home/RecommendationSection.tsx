import { router } from 'expo-router';
import { Fragment, useCallback, useMemo, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ContestCard } from '@/components/contests/ContestCard';
import { ErrorView, LoadingView, Press, Text } from '@/components/ui';
import type { Contest } from '@/screens/contests/contest';
import { color, space } from '@/theme';

type RecommendationSectionProps = {
  userName?: string;
  contests: Contest[] | undefined; // 아직 못 받았으면 undefined
  isError: boolean; // 처음 받기에 실패했는지
  onRetry: () => void;
  onPressMore: () => void; // 추천 공모전 더보기 화면으로
  style?: StyleProp<ViewStyle>;
};

export function RecommendationSection({
  userName,
  contests,
  isError,
  onRetry,
  onPressMore,
  style,
}: RecommendationSectionProps) {
  // TODO: API 연결 전까지 화면 안에서만 저장 상태를 기억해요
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const displayedContests = useMemo(
    () =>
      (contests ?? []).map((contest) =>
        savedIds.has(contest.id) ? { ...contest, scraps: contest.scraps + 1 } : contest,
      ),
    [contests, savedIds],
  );

  // ContestCard가 memo라서 함수를 useCallback으로 고정해요
  const openContest = useCallback(
    (contest: Contest) => router.push({ pathname: '/contest/[id]', params: { id: contest.id } }),
    [],
  );
  const toggleSave = useCallback((contest: Contest) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(contest.id)) next.delete(contest.id);
      else next.add(contest.id);
      return next;
    });
  }, []);

  return (
    <View style={[S.section, style]}>
      <View style={S.header}>
        <Text variant="titleLg">{userName ? `${userName}님을 위한 추천` : '추천 공모전'}</Text>
        <Press
          onPress={onPressMore}
          touchSize={20}
          accessibilityRole="button"
          accessibilityLabel="추천 공모전 더보기"
        >
          <Text variant="caption" color="textMuted">
            더보기 ›
          </Text>
        </Press>
      </View>

      {/* 처음 받는 중이거나 실패했을 때는 목록 자리에 로딩 / 다시 시도를 보여줘요 */}
      {contests === undefined &&
        (isError ? (
          <ErrorView
            variant="section"
            title="추천 공모전을 불러오지 못했어요"
            onRetry={onRetry}
            retryAccessibilityLabel="추천 공모전 다시 불러오기"
          />
        ) : (
          <LoadingView variant="section" accessibilityLabel="추천 공모전 불러오는 중" />
        ))}

      {/* 추천할 공모전이 없어도 섹션은 남기고 목록 자리에 안내를 보여줘요 */}
      {contests !== undefined && displayedContests.length === 0 && (
        <View style={S.empty}>
          <Text color="textMuted">
            {userName ? `${userName}님을 위한 공모전이 아직 없어요` : '추천 공모전이 아직 없어요'}
          </Text>
        </View>
      )}

      <View>
        {displayedContests.map((contest, index) => (
          <Fragment key={contest.id}>
            {index > 0 && <View style={S.separator} />}
            <ContestCard
              contest={contest}
              index={index}
              saved={savedIds.has(contest.id)}
              onPress={openContest}
              onToggleSave={toggleSave}
            />
          </Fragment>
        ))}
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  section: {
    paddingTop: space[6],
    paddingBottom: space[4],
    gap: space[1],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space[4],
  },
  empty: {
    paddingVertical: space[8],
    alignItems: 'center',
  },
  separator: {
    height: 1,
    backgroundColor: color.lineSoft,
    marginHorizontal: space[5],
  },
});
