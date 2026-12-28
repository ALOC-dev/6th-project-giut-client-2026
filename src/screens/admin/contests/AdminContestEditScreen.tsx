import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { findCachedAdminCompetition } from '@/api/admin';
import { Text } from '@/components/ui';
import { color, radius, shadow, space } from '@/theme';

import { AdminContestFormScreen, BackLink } from './AdminContestFormScreen';

// 공모전 하나를 조회하는 관리자 API가 없어서, 목록에서 불러온 값으로 수정 화면을 열어요
// 이 화면에서 새로고침하면 목록이 없어서 목록에서 다시 열어달라고 안내해요
export function AdminContestEditScreen({ competitionId }: { competitionId: number | null }) {
  const queryClient = useQueryClient();
  const [competition] = useState(() =>
    competitionId === null ? null : findCachedAdminCompetition(queryClient, competitionId),
  );

  if (competition) {
    return <AdminContestFormScreen key={competition.id} competition={competition} />;
  }

  return (
    <>
      <BackLink onPress={() => router.navigate('/admin/contests')} />
      <View style={styles.card}>
        <Text variant="titleMd">공모전 정보를 찾지 못했어요</Text>
        <Text variant="body" color="textSecondary">
          공모전 관리 목록에서 수정 버튼을 다시 눌러주세요.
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
