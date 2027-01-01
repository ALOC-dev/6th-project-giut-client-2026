import { router } from 'expo-router';
import { Fragment, useCallback } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ContestCard } from '@/components/contests/ContestCard';
import { LockIcon } from '@/components/icons';
import { ErrorView, LoadingView, Press, Text } from '@/components/ui';
import type { Contest } from '@/screens/contests/contest';
import { color, space } from '@/theme';
import { VerifyLockCard } from '@/verification';

type RecommendationSectionProps = {
  locked?: boolean; // 학생 인증 전이면 목록 자리에 인증 안내를 보여줘요
  userName?: string;
  contests: Contest[] | undefined; // 아직 못 받았으면 undefined
  isError: boolean; // 처음 받기에 실패했는지
  onRetry: () => void;
  scrappedIds: Set<string>; // 스크랩한 공모전 ID
  onToggleScrap: (contest: Contest) => void;
  onPressMore: () => void; // 추천 공모전 더보기 화면으로
  style?: StyleProp<ViewStyle>;
};

export function RecommendationSection({
  locked = false,
  userName,
  contests,
  isError,
  onRetry,
  scrappedIds,
  onToggleScrap,
  onPressMore,
  style,
}: RecommendationSectionProps) {
  const displayedContests = locked ? [] : (contests ?? []);

  // ContestCard가 memo라서 함수를 useCallback으로 고정해요
  const openContest = useCallback(
    (contest: Contest) => router.push({ pathname: '/contest/[id]', params: { id: contest.id } }),
    [],
  );

  return (
    <View style={[S.section, style]}>
      <View style={S.header}>
        <Text variant="titleLg">{userName ? `${userName}님을 위한 추천` : '추천 공모전'}</Text>
        <Press
          onPress={onPressMore}
          touchSize={20}
          accessibilityRole="button"
          accessibilityLabel={locked ? '추천 공모전 더보기, 학생 인증 필요' : '추천 공모전 더보기'}
          style={S.more}
        >
          {locked && <LockIcon size={13} />}
          <Text variant="caption" color="textMuted">
            더보기 ›
          </Text>
        </Press>
      </View>

      {locked && <VerifyLockCard style={S.lockCard} />}

      {/* 처음 받는 중이거나 실패했을 때는 목록 자리에 로딩 / 다시 시도를 보여줘요 */}
      {!locked &&
        contests === undefined &&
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
      {!locked && contests !== undefined && displayedContests.length === 0 && (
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
              saved={scrappedIds.has(contest.id)}
              onPress={openContest}
              onToggleSave={onToggleScrap}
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
  more: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  lockCard: { marginTop: space[2], marginHorizontal: space[4] },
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
