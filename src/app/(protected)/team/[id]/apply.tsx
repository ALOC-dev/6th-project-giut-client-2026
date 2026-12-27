import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { getApiErrorMessage, getApiErrorStatus } from '@/api/errors';
import { useAllProfileRoles, useMyProfile } from '@/api/profile';
import { useApplyTeam, useTeamDetail } from '@/api/team';
import { ErrorView, LoadingView, Press, Text } from '@/components/ui';
import { toRoleLookup } from '@/screens/contest-detail';
import {
  canApplyTeam,
  TeamApplyScreen,
  toApplyQuestions,
  toApplyTeam,
  toApplyTeamRequest,
} from '@/screens/team-apply';
import { color, radius, space } from '@/theme';

const NOT_FOUND = 404;
const CONFLICT = 409;

function getApplyTeamErrorMessage(error: unknown) {
  if (getApiErrorStatus(error) === NOT_FOUND) {
    return '팀을 찾을 수 없어요. 삭제되었을 수 있어요.';
  }
  if (getApiErrorStatus(error) === CONFLICT) {
    return '이미 지원했거나 참여 중인 팀이에요. 모집이 마감됐을 수도 있어요.';
  }
  return getApiErrorMessage(error);
}

export default function TeamApplyRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const teamId = Number(id);
  const validId = Number.isInteger(teamId) && teamId > 0;

  const detail = useTeamDetail(teamId, { enabled: validId });
  const roles = useAllProfileRoles({ enabled: validId });
  const myProfile = useMyProfile();
  const myUserId = myProfile.data?.profile?.userId ?? null;
  const { mutateAsync: applyTeam } = useApplyTeam();

  const prepared = useMemo(() => {
    if (!detail.data || !roles.data) return null;
    const team = toApplyTeam(detail.data, toRoleLookup(roles.data));
    return {
      team,
      questions: toApplyQuestions(detail.data),
      open: canApplyTeam(detail.data, team),
    };
  }, [detail.data, roles.data]);

  if (!validId || getApiErrorStatus(detail.error) === NOT_FOUND) {
    return (
      <ApplyUnavailable
        title="지원할 팀을 찾지 못했어요."
        body="이전 화면으로 돌아가 다시 확인해 주세요."
      />
    );
  }

  if (!prepared || myProfile.isPending) {
    if (!detail.isError && !roles.isError) {
      return <LoadingView accessibilityLabel="팀 지원 준비 중" />;
    }
    return (
      <ErrorView
        title="팀 지원을 준비하지 못했어요"
        onRetry={() => {
          if (detail.isError) void detail.refetch();
          if (roles.isError) void roles.refetch();
        }}
        retryAccessibilityLabel="팀 지원 다시 준비하기"
      />
    );
  }

  if (myUserId !== null && detail.data?.leaderUserId === myUserId) {
    return (
      <ApplyUnavailable title="내가 만든 팀이에요." body="내가 팀장인 팀에는 지원할 수 없어요." />
    );
  }

  if (!prepared.open) {
    return (
      <ApplyUnavailable
        title="모집이 마감된 팀이에요."
        body="현재는 이 팀에 지원서를 보낼 수 없어요."
      />
    );
  }

  const { team, questions } = prepared;

  return (
    <>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <TeamApplyScreen
        team={team}
        questions={questions}
        userName={myProfile.data?.profile?.nickname}
        onExit={() => router.back()}
        onSubmit={async (draft) => {
          await applyTeam({ teamId, request: toApplyTeamRequest(draft, team, questions) });
        }}
        getSubmitErrorMessage={getApplyTeamErrorMessage}
        onDone={() => router.replace('/team')}
      />
    </>
  );
}

function ApplyUnavailable({ title, body }: { title: string; body: string }) {
  return (
    <>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <View style={styles.notFound}>
        <Text variant="titleLg">{title}</Text>
        <Text variant="body" color="textBody" style={styles.description}>
          {body}
        </Text>
        <Press
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="이전 화면으로 돌아가기"
          style={styles.backButton}
        >
          <Text variant="button" color="surface">
            돌아가기
          </Text>
        </Press>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[5],
    backgroundColor: color.surface,
  },
  description: { marginTop: space[2], textAlign: 'center' },
  backButton: {
    height: 52,
    marginTop: space[6],
    paddingHorizontal: space[8],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.xl,
    backgroundColor: color.brand,
  },
});
