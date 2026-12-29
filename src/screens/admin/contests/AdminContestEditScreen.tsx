import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useFreshAdminCompetition } from '@/api/admin';
import { ErrorView, LoadingView, Text } from '@/components/ui';
import { color, radius, shadow, space } from '@/theme';

import { AdminContestFormScreen, BackLink } from './AdminContestFormScreen';

// 공모전 하나를 조회하는 관리자 API가 없어서, 이 공모전이 있던 목록을 서버에서 새로 받아 최신 값으로 열어요
// 목록에서 열지 않았거나(이 화면에서 새로고침) 그 사이 삭제·상태 변경으로 목록에서 빠졌으면, 목록에서 다시 열어달라고 안내해요
export function AdminContestEditScreen({ competitionId }: { competitionId: number | null }) {
  const fresh = useFreshAdminCompetition(competitionId);

  if (fresh.status === 'ready') {
    return <AdminContestFormScreen key={fresh.competition.id} competition={fresh.competition} />;
  }

  if (fresh.status === 'loading') {
    return <LoadingView variant="section" accessibilityLabel="최신 공모전 정보를 불러오는 중" />;
  }

  if (fresh.status === 'error') {
    return (
      <>
        <BackLink onPress={() => router.navigate('/admin/contests')} />
        <ErrorView
          variant="section"
          title="최신 공모전 정보를 불러오지 못했어요"
          onRetry={fresh.retry}
        />
      </>
    );
  }

  return (
    <>
      <BackLink onPress={() => router.navigate('/admin/contests')} />
      <View style={styles.card}>
        <Text variant="titleMd">공모전 정보를 찾지 못했어요</Text>
        <Text variant="body" color="textSecondary">
          그 사이 삭제되거나 상태가 바뀌었을 수 있어요. 공모전 관리 목록에서 수정 버튼을 다시
          눌러주세요.
        </Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    minHeight: 200,
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    ...shadow.card,
  },
});
