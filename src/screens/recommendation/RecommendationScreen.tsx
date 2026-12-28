import { FlatList, StyleSheet, View } from 'react-native';

import { ContestCard } from '@/components/contests/ContestCard';
import { DetailHeader } from '@/components/header/DetailHeader';
import { Text } from '@/components/ui';
import type { Contest } from '@/screens/contests/contest';
import { color, radius, space } from '@/theme';

// 스크랩은 이번 범위가 아니라 버튼만 보여줘요. TODO: 추천 API와 함께 스크랩 연결
const NOOP_SCRAP = (_contest: Contest) => undefined;

type RecommendationScreenProps = {
  userName?: string; // 프로필이 없으면 undefined
  contests: Contest[]; // 추천 순서대로 전체
  onPressContest: (contest: Contest) => void;
};

// 추천 공모전 더보기. 홈 추천 섹션의 전체 목록이에요
export function RecommendationScreen({
  userName,
  contests,
  onPressContest,
}: RecommendationScreenProps) {
  return (
    <View style={S.screen}>
      <DetailHeader background="surface" />
      <FlatList
        data={contests}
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
        // 시안처럼 공모전마다 테두리가 있는 카드로 감싸요
        renderItem={({ item, index }) => (
          <View style={S.card}>
            <ContestCard
              contest={item}
              index={index}
              saved={false}
              onPress={onPressContest}
              onToggleSave={NOOP_SCRAP}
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
});
