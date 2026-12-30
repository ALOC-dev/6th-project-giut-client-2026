import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { getApiErrorStatus } from '@/api/errors';
import { useAllProfileRoles, useMyProfile } from '@/api/profile';
import { useDeleteTeam, useTeamDetail, useUpdateTeam } from '@/api/team';
import { toRoleOptions } from '@/screens/profile-edit';
import { TeamEditScreen } from '@/screens/team-edit';
import {
  TeamDetailErrorScreen,
  TeamDetailLoadingScreen,
  TeamNotFoundScreen,
} from '@/screens/teams';

const NOT_FOUND_STATUSES = new Set([400, 404]);

const firstParam = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

// 팀 정보 수정 (팀장). 팀 상세의 '팀 정보 수정하기'로 들어와요
export default function TeamEditRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = firstParam(params.id) ?? '';

  if (!/^\d+$/.test(id) || Number(id) <= 0) return <TeamNotFoundScreen />;
  return <TeamEditContent key={id} teamId={Number(id)} />;
}

function TeamEditContent({ teamId }: { teamId: number }) {
  // 팀 상세에서 들어오면 이미 받은 팀이 있어서 보통 바로 보여요
  const detail = useTeamDetail(teamId);
  const roles = useAllProfileRoles();
  const myProfile = useMyProfile();
  const { mutateAsync: updateTeam } = useUpdateTeam();
  const { mutateAsync: deleteTeam } = useDeleteTeam();

  if (NOT_FOUND_STATUSES.has(getApiErrorStatus(detail.error) ?? 0)) return <TeamNotFoundScreen />;

  // 내 프로필이 없으면 팀장인지 알 수 없어요. 실패했을 때 팀 상세로 보내지 않고 다시 불러오게 해요
  if (!detail.data || !roles.data || !myProfile.data) {
    if (detail.isError || roles.isError || myProfile.isError) {
      return (
        <TeamDetailErrorScreen
          onRetry={() => {
            if (detail.isError) void detail.refetch();
            if (roles.isError) void roles.refetch();
            if (myProfile.isError) void myProfile.refetch();
          }}
        />
      );
    }
    return <TeamDetailLoadingScreen />;
  }

  // 팀장만 고칠 수 있어요. 링크 등으로 다른 사람이 들어오면 팀 상세로 보내요
  const myUserId = myProfile.data?.profile?.userId ?? null;
  if (myUserId === null || detail.data.leaderUserId !== myUserId) {
    return <Redirect href={{ pathname: '/team/[id]', params: { id: String(teamId) } }} />;
  }

  return (
    <TeamEditScreen
      team={detail.data}
      roleOptions={toRoleOptions(roles.data)}
      onClose={() => router.back()}
      // 요청만 보내면 성공 시 닫기, 실패 시 안내는 화면이 처리해요
      onSave={async (request) => {
        await updateTeam({ teamId, request });
      }}
      onDelete={async () => {
        await deleteTeam(teamId);
      }}
      // 지운 팀의 상세로 돌아가지 않게 수정 화면과 팀 상세를 함께 닫아요
      onDeleted={() => router.dismiss(2)}
    />
  );
}
