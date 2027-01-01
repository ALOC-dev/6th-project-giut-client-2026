import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { getApiErrorMessage, getApiErrorStatus } from '@/api/errors';
import { useAllProfileRoles } from '@/api/profile';
import { useCreateTeam } from '@/api/team';
import { ErrorView, LoadingView, StatusScreen } from '@/components/ui';
import { TeamCreateScreen, toCreateTeamRequest, toTeamRoleOptions } from '@/screens/team-create';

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

// 돌아갈 화면이 없으면(주소로 바로 연 경우) 홈으로 가요
const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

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
      <StatusScreen button="backLeft" onClose={leave}>
        <ErrorView
          title="팀을 만들 공모전을 찾지 못했어요"
          body="공모전 화면에서 다시 시도해 주세요."
        />
      </StatusScreen>
    );
  }

  if (!roleOptions) {
    return (
      <StatusScreen button="backLeft" onClose={leave}>
        {!roles.isError ? (
          <LoadingView accessibilityLabel="팀 만들기 준비 중" />
        ) : (
          <ErrorView
            title="팀 만들기를 준비하지 못했어요"
            onRetry={roles.refetch}
            retryAccessibilityLabel="팀 만들기 다시 준비하기"
          />
        )}
      </StatusScreen>
    );
  }

  return (
    <>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <TeamCreateScreen
        roleOptions={roleOptions}
        onExit={leave}
        onSubmit={async (draft) => {
          await createTeam(toCreateTeamRequest(draft, competitionId, roleOptions));
        }}
        getSubmitErrorMessage={getCreateTeamErrorMessage}
        // 팀 만들기 화면을 닫고 아래에 깔린 탭으로 돌아가요 (replace는 탭 화면을 하나 더 쌓아요)
        onDone={() => router.dismissTo('/team')}
      />
    </>
  );
}
