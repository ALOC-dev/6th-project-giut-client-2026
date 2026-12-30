import type { TeamDetail, UpdateTeamRequest } from '@/api/team';
import { ROLE_KEYS, type RoleOptions, type RoleSelection } from '@/screens/profile-edit/roles';
import { isActivityComplete, type TeamActivityValue } from '@/screens/team-create/teamActivity';
import { MAX_TEAM_NAME_LENGTH, type ActivityMode } from '@/screens/team-create/constants';
import {
  ACTIVITY_MODE_CODE,
  COLLABORATION_TOOL_CODE,
  MEETING_PLACE_CODE,
} from '@/screens/team-create/teamRequest';

// 팀 정보 수정 화면에서 고칠 수 있는 것들
// 최대 팀원 수와 모집 분야, 지원서 질문은 이 화면에서 바꾸지 않아요
export type TeamEditForm = {
  name: string;
  leaderRole: RoleSelection; // 팀장 역할. 큰 역할 하나와 세부 역할 하나
  activity: TeamActivityValue;
  description: string;
};

export const MIN_TEAM_NAME_LENGTH = 2;

// 코드 → 화면 글자 (팀 만들기의 글자 → 코드 표를 뒤집어요)
function invert<T extends string>(table: Record<string, T | undefined>) {
  const inverted = new Map<T, string>();
  Object.entries(table).forEach(([label, code]) => {
    if (code) inverted.set(code, label);
  });
  return inverted;
}

const ACTIVITY_MODE_LABEL = invert(ACTIVITY_MODE_CODE) as Map<string, ActivityMode>;
const MEETING_PLACE_LABEL = invert(MEETING_PLACE_CODE);
const COLLABORATION_TOOL_LABEL = invert(COLLABORATION_TOOL_CODE);

// 팀장의 세부 역할 코드로 큰 역할을 찾아서 둘 다 고른 채로 시작해요
function toLeaderRole(leaderRoleCode: string | null, options: RoleOptions): RoleSelection {
  const key = leaderRoleCode
    ? ROLE_KEYS.find((roleKey) => options[roleKey]?.some(({ code }) => code === leaderRoleCode))
    : undefined;
  return key && leaderRoleCode
    ? { primaryKeys: [key], roles: [leaderRoleCode] }
    : { primaryKeys: [], roles: [] };
}

// 서버의 팀 상세 → 수정 화면의 처음 값
export function toTeamEditForm(detail: TeamDetail, options: RoleOptions): TeamEditForm {
  return {
    name: detail.name,
    leaderRole: toLeaderRole(detail.leaderRoleCode, options),
    activity: {
      mode: ACTIVITY_MODE_LABEL.get(detail.activityMode) ?? null,
      meetings: Math.min(Math.max(detail.weeklyMeetingCount, 0), 4),
      place: (detail.meetingPlace && MEETING_PLACE_LABEL.get(detail.meetingPlace)) ?? null,
      tools: detail.collaborationTools.flatMap((tool) => {
        const label = COLLABORATION_TOOL_LABEL.get(tool);
        return label ? [label] : [];
      }),
    },
    description: detail.description ?? '',
  };
}

// 저장할 수 있는지: 이름 2~12자, 팀장 세부 역할, 활동 방식에 맞는 항목
export function isTeamEditFormComplete({ name, leaderRole, activity }: TeamEditForm) {
  const nameLength = name.trim().length;
  return (
    nameLength >= MIN_TEAM_NAME_LENGTH &&
    nameLength <= MAX_TEAM_NAME_LENGTH &&
    leaderRole.roles.length === 1 &&
    isActivityComplete(activity)
  );
}

// 수정 화면의 값 → 수정 API 요청
// 최대 팀원 수는 필수라서 지금 값을 그대로 보내고, 팀장 역할은 바꿨을 때만 보내요
export function toUpdateTeamRequest(detail: TeamDetail, form: TeamEditForm): UpdateTeamRequest {
  const { mode, meetings, place, tools } = form.activity;
  if (!mode) throw new Error('활동 방식을 골라 주세요.');

  const activityMode = ACTIVITY_MODE_CODE[mode];
  const usesPlace = activityMode !== 'ONLINE';
  const usesTools = activityMode !== 'OFFLINE';
  const meetingPlace = place ? MEETING_PLACE_CODE[place] : undefined;
  const collaborationTools = tools.flatMap((tool) => {
    const code = COLLABORATION_TOOL_CODE[tool];
    return code ? [code] : [];
  });
  const leaderRoleCode = form.leaderRole.roles[0];

  return {
    name: form.name.trim(),
    // 소개를 지웠을 때도 지운 대로 저장되게 빈 글자를 보내요
    description: form.description.trim(),
    activityMode,
    maxMemberCount: detail.maxMemberCount,
    weeklyMeetingCount: meetings,
    ...(usesPlace && meetingPlace ? { meetingPlace } : {}),
    ...(usesTools ? { collaborationTools } : {}),
    ...(leaderRoleCode && leaderRoleCode !== detail.leaderRoleCode ? { leaderRoleCode } : {}),
  };
}
