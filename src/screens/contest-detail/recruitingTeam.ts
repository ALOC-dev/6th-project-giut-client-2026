import type { CodeName, PrimaryRoleCode } from '@/api/profile';
import type {
  CompetitionTeam,
  TeamActivityMode,
  TeamCollaborationTool,
  TeamMeetingPlace,
  TeamMember,
} from '@/api/team';
import type {
  ActivityFrequency,
  ActivityPlace,
  CooperationTool,
  Member,
  OperationMethod,
  RecruitingRole,
  RoleKey,
  Team,
} from '@/screens/teams/team';

export type RoleLookup = Map<string, { role: RoleKey; name: string }>;

const PRIMARY_ROLE_KEY: Record<PrimaryRoleCode, RoleKey> = {
  DEVELOPMENT: 'dev',
  DESIGN: 'design',
  PLANNING: 'plan',
  MARKETING: 'mkt',
};

const FALLBACK_ROLE: RoleKey = 'dev';

const OPERATION_METHOD: Record<TeamActivityMode, OperationMethod> = {
  ONLINE: 'online',
  OFFLINE: 'offline',
  HYBRID: 'both',
};

const ACTIVITY_PLACE: Record<TeamMeetingPlace, ActivityPlace> = {
  CAMPUS: '교내',
  SEOUL: '서울 전체',
  METROPOLITAN_AREA: '수도권',
  ANYWHERE: '상관 없음',
};

const COOPERATION_TOOL: Record<TeamCollaborationTool, CooperationTool> = {
  DISCORD: '디스코드',
  ZOOM: '줌',
  GOOGLE_MEET: '구글 밋',
  NOTION: '노션',
  SLACK: '슬랙',
};

export function toRoleLookup(rolesByCode: Record<PrimaryRoleCode, CodeName[]>): RoleLookup {
  const lookup: RoleLookup = new Map();
  (Object.keys(PRIMARY_ROLE_KEY) as PrimaryRoleCode[]).forEach((primaryRole) => {
    rolesByCode[primaryRole]?.forEach(({ code, name }) => {
      lookup.set(code, { role: PRIMARY_ROLE_KEY[primaryRole], name });
    });
  });
  return lookup;
}

function toActivityFrequency(weeklyMeetingCount: number): ActivityFrequency {
  if (weeklyMeetingCount >= 4) return '주 4회+';
  if (weeklyMeetingCount === 3) return '주 3회';
  if (weeklyMeetingCount === 2) return '주 2회';
  return '주 1회';
}

// 팀원 목록 API의 팀원. 탈퇴했거나 내보낸 팀원은 빼고, 팀장을 맨 앞에 둬요
function toMembers(
  teamMembers: TeamMember[],
  leaderUserId: number,
  roleOf: (code: string | null) => RoleKey | undefined,
): Member[] {
  return teamMembers
    .filter((member) => member.status === 'ACTIVE')
    .map((member) => ({
      id: String(member.teamMemberId),
      name: member.nickname,
      role:
        (member.primaryRole && PRIMARY_ROLE_KEY[member.primaryRole]) ??
        roleOf(member.roleCode) ??
        FALLBACK_ROLE,
      position: member.roleName ?? '',
      isLeader: member.role === 'LEADER' || member.userId === leaderUserId,
    }))
    .sort((a, b) => Number(b.isLeader) - Number(a.isLeader));
}

// 팀 응답을 화면 모델로 바꿔요. 공모전 상세의 모집 팀 카드와 팀 상세 화면이 함께 써요
// 팀원 목록(teamMembers)을 넘기면 실제 팀원을, 없으면 모집 현황으로 만든 자리표시 팀원을 보여줘요
export function toRecruitingTeam(
  { summary, detail }: CompetitionTeam,
  contest: { id: string; deadline: string | null },
  roles: RoleLookup,
  myUserId: number | null = null,
  teamMembers?: TeamMember[],
): Team {
  const teamId = String(summary.teamId);
  const roleOf = (code: string | null) => (code ? roles.get(code)?.role : undefined);

  function placeholderMembers(): Member[] {
    const placeholders: Member[] = [
      {
        id: `${teamId}-leader`,
        name: '팀장',
        role: roleOf(detail?.leaderRoleCode ?? null) ?? FALLBACK_ROLE,
        position: (detail?.leaderRoleCode && roles.get(detail.leaderRoleCode)?.name) || '',
        isLeader: true,
      },
    ];
    detail?.recruitments.forEach(({ roleCode, filledCount }) => {
      for (let index = 0; index < filledCount; index += 1) {
        placeholders.push({
          id: `${teamId}-${roleCode}-${index}`,
          name: '팀원',
          role: roleOf(roleCode) ?? FALLBACK_ROLE,
          position: roles.get(roleCode)?.name ?? roleCode,
          isLeader: false,
        });
      }
    });
    while (placeholders.length < summary.currentMemberCount) {
      placeholders.push({
        id: `${teamId}-member-${placeholders.length}`,
        name: '팀원',
        role: FALLBACK_ROLE,
        position: '',
        isLeader: false,
      });
    }
    placeholders.length = Math.max(1, Math.min(placeholders.length, summary.currentMemberCount));
    return placeholders;
  }

  const members: Member[] = teamMembers
    ? toMembers(teamMembers, summary.leaderUserId, roleOf)
    : placeholderMembers();

  const recruitingRoles: RecruitingRole[] = (detail?.recruitments ?? []).flatMap(
    ({ roleCode, requiredCount, filledCount }) => {
      const count = requiredCount - filledCount;
      if (count <= 0) return [];
      return [
        {
          role: roleOf(roleCode) ?? FALLBACK_ROLE,
          position: roles.get(roleCode)?.name ?? roleCode,
          count,
        },
      ];
    },
  );

  return {
    id: teamId,
    bookmarked: summary.scrapped,
    isMine: myUserId !== null && summary.leaderUserId === myUserId,
    contestId: contest.id,
    name: summary.name,
    capacity: summary.maxMemberCount,
    closed: summary.status !== 'RECRUITING',
    contestDeadline: contest.deadline,
    members,
    recruitingRoles,
    description: detail?.description ?? '',
    operationMethod: OPERATION_METHOD[summary.activityMode],
    activityFrequency: toActivityFrequency(detail?.weeklyMeetingCount ?? 1),
    activityPlace: detail?.meetingPlace ? ACTIVITY_PLACE[detail.meetingPlace] : '상관 없음',
    cooperationTools: (detail?.collaborationTools ?? []).map((tool) => COOPERATION_TOOL[tool]),
  };
}
