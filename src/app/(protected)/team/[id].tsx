import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { competitionKeys, useCompetitionSchedules } from '@/api';
import { getApiErrorStatus } from '@/api/errors';
import { useAllProfileRoles, useMyProfile } from '@/api/profile';
import { useTeamDetail, useTeamMembers } from '@/api/team';
import { toRecruitingTeam, toRoleLookup } from '@/screens/contest-detail';
import {
  TeamBottomBar,
  TeamDetailErrorScreen,
  TeamDetailLoadingScreen,
  TeamDetailScreen,
  TeamNotFoundScreen,
} from '@/screens/teams';

// 없는 팀, 잘못된 ID, 삭제된 공모전의 팀에 팀원이 아닌 사람이 들어온 경우예요
const NOT_FOUND_STATUSES = new Set([400, 404]);
const EMPTY_ROLES = { DEVELOPMENT: [], DESIGN: [], PLANNING: [], MARKETING: [] };

export default function TeamDetailRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const teamId = id && /^\d+$/.test(id) ? Number(id) : 0;

  if (teamId <= 0) return <TeamNotFoundScreen />;
  return <TeamDetailContent key={teamId} teamId={teamId} />;
}

function TeamDetailContent({ teamId }: { teamId: number }) {
  const queryClient = useQueryClient();
  const detail = useTeamDetail(teamId);
  const members = useTeamMembers(teamId);
  // 역할 이름을 못 받아도 팀은 보여줘요 (역할 코드가 그대로 보여요)
  const roles = useAllProfileRoles();
  const roleLookup = useMemo(() => toRoleLookup(roles.data ?? EMPTY_ROLES), [roles.data]);
  const waitingRoles = !roles.data && !roles.isError;
  const myUserId = useMyProfile().data?.profile?.userId ?? null;

  // 공모전 제목과 접수 마감일. 공모전 상세 API라서 부를 때마다 조회수가 올라가니 5분 동안은 다시 받지 않아요
  const competitionId = detail.data?.competitionId;
  const competitionIds = useMemo(() => (competitionId ? [competitionId] : []), [competitionId]);
  const { schedules, settled } = useCompetitionSchedules(competitionIds);
  const schedule = competitionId ? schedules.get(competitionId) : undefined;

  const team = useMemo(() => {
    if (!detail.data || !members.data || !schedule || waitingRoles) return null;
    return toRecruitingTeam(
      { summary: detail.data, detail: detail.data },
      {
        id: String(detail.data.competitionId),
        deadline: schedule.found ? schedule.deadline : null,
      },
      roleLookup,
      myUserId,
      members.data,
    );
  }, [detail.data, members.data, schedule, waitingRoles, roleLookup, myUserId]);

  if (
    NOT_FOUND_STATUSES.has(getApiErrorStatus(detail.error) ?? 0) ||
    NOT_FOUND_STATUSES.has(getApiErrorStatus(members.error) ?? 0)
  ) {
    return <TeamNotFoundScreen />;
  }

  // 공모전 정보는 404가 아닌 이유로 실패하면 schedules에 들어오지 않아요
  const scheduleFailed = competitionId !== undefined && settled && !schedule;
  if (detail.isError || members.isError || scheduleFailed) {
    const retry = () => {
      if (detail.isError) void detail.refetch();
      if (members.isError) void members.refetch();
      if (scheduleFailed) {
        void queryClient.invalidateQueries({ queryKey: competitionKeys.schedule(competitionId) });
      }
    };
    return <TeamDetailErrorScreen onRetry={retry} />;
  }

  if (!team || !schedule) return <TeamDetailLoadingScreen />;

  const bottomBar = (
    <TeamBottomBar closed={team.closed} onPressInquiry={() => {}} onPressApply={() => {}} />
  );

  return (
    <TeamDetailScreen
      team={team}
      contestTitle={schedule.found ? schedule.title : undefined}
      contestDeleted={!schedule.found}
      onPressContest={() =>
        router.push({ pathname: '/contest/[id]', params: { id: team.contestId } })
      }
      bottomBar={bottomBar}
    />
  );
}
