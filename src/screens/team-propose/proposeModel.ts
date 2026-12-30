import { getApiErrorMessage, getApiErrorStatus } from '@/api/errors';
import type { MyTeam, TeamRecruitment } from '@/api/team';
import type { RoleLookup } from '@/screens/contest-detail/recruitingTeam';
import type { RoleKey } from '@/screens/teams/team';

export const PROPOSE_MESSAGE_MAX_LENGTH = 500;

export type ProposeRoleOption = {
  roleCode: string;
  label: string;
  role: RoleKey;
  remaining: number;
};

/** 제안을 보낼 수 있는 팀. 내가 팀장이고, 모집 중이고, 공모전 접수가 끝나지 않은 팀이에요. */
export function toProposableTeams(teams: MyTeam[], overCompetitionIds: Set<number>) {
  return teams.filter(
    (team) =>
      team.myRole === 'LEADER' &&
      team.status === 'RECRUITING' &&
      !overCompetitionIds.has(team.competitionId),
  );
}

/** 팀장 팀의 공모전 ID. 접수 마감을 확인하려고 받아요. */
export function toLeaderCompetitionIds(teams: MyTeam[]) {
  const ids = new Set(
    teams.filter((team) => team.myRole === 'LEADER').map((team) => team.competitionId),
  );
  return [...ids].sort((a, b) => a - b);
}

/** 자리가 남은 모집 분야만 골라요. */
export function toProposeRoleOptions(
  recruitments: TeamRecruitment[],
  roles: RoleLookup,
): ProposeRoleOption[] {
  return recruitments.flatMap(({ roleCode, requiredCount, filledCount }) => {
    const remaining = requiredCount - filledCount;
    if (remaining <= 0) return [];
    const known = roles.get(roleCode);
    return [{ roleCode, label: known?.name ?? roleCode, role: known?.role ?? 'dev', remaining }];
  });
}

/** 처음에 골라 둘 분야. 상대 프로필의 세부 역할과 같은 분야가 있으면 그걸, 없으면 첫 분야예요. */
export function pickDefaultRoleCode(options: ProposeRoleOption[], targetRoleCodes: string[]) {
  const matched = targetRoleCodes.find((code) =>
    options.some((option) => option.roleCode === code),
  );
  return matched ?? options[0]?.roleCode ?? null;
}

export function getProposeErrorMessage(error: unknown) {
  const status = getApiErrorStatus(error);
  if (status === 403) return '이 팀의 팀장만 제안할 수 있어요.';
  if (status === 404) return '팀이나 상대를 찾을 수 없어요. 팀 목록을 다시 확인해주세요.';
  return getApiErrorMessage(error) ?? '제안을 보내지 못했어요. 잠시 후 다시 시도해주세요.';
}
