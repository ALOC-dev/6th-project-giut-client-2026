import * as Clipboard from 'expo-clipboard';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { getApiErrorMessage, getApiErrorStatus } from '@/api/errors';
import { useAllProfileRoles } from '@/api/profile';
import { useCreateTeam } from '@/api/team';
import { ErrorView, LoadingView } from '@/components/ui';
import { TeamCreateScreen, toCreateTeamRequest, toTeamRoleOptions } from '@/screens/team-create';

const teamShareUrl = (teamId: number) => `https://giut.app/team/${teamId}`;

const NOT_FOUND = 404;
const CONFLICT = 409;

function getCreateTeamErrorMessage(error: unknown) {
  if (getApiErrorStatus(error) === NOT_FOUND) {
    return '공모전을 찾을 수 없어요. 마감되었거나 삭제되었을 수 있어요.';
  }
  if (getApiErrorStatus(error) === CONFLICT) {
    return '이 공모전에 이미 모집 중인 팀이 있거나 모집이 마감됐어요.';
  }
  return getApiErrorMessage(error);
}

export default function TeamCreateRoute() {
  const params = useLocalSearchParams<{ contestId?: string | string[] }>();
  const contestId = Array.isArray(params.contestId) ? params.contestId[0] : params.contestId;
  const competitionId = Number(contestId);

  const roles = useAllProfileRoles();
  const roleOptions = useMemo(
    () => (roles.data ? toTeamRoleOptions(roles.data) : null),
    [roles.data],
  );
  const { mutateAsync: createTeam } = useCreateTeam();

  if (!contestId || !Number.isInteger(competitionId) || competitionId <= 0) {
    return (
      <ErrorView
        title="팀을 만들 공모전을 찾지 못했어요"
        body="공모전 화면에서 다시 시도해 주세요."
      />
    );
  }

  if (!roleOptions) {
    if (!roles.isError) return <LoadingView accessibilityLabel="팀 만들기 준비 중" />;
    return (
      <ErrorView
        title="팀 만들기를 준비하지 못했어요"
        onRetry={roles.refetch}
        retryAccessibilityLabel="팀 만들기 다시 준비하기"
      />
    );
  }

  return (
    <>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <TeamCreateScreen
        roleOptions={roleOptions}
        onExit={() => router.back()}
        onSubmit={async (draft) => {
          const team = await createTeam(toCreateTeamRequest(draft, competitionId, roleOptions));
          return { shareUrl: teamShareUrl(team.teamId) };
        }}
        getSubmitErrorMessage={getCreateTeamErrorMessage}
        onCopyLink={async (url) => {
          await Clipboard.setStringAsync(url);
        }}
        onDone={() => router.replace('/team')}
      />
    </>
  );
}
