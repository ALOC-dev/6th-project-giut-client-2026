import type {
  CreateTeamRequest,
  TeamActivityMode,
  TeamCollaborationTool,
  TeamMeetingPlace,
} from '@/api/team';

import { TEAM_ROLES, type ActivityMode, type TeamRoleOptions } from './constants';
import { recruitKey, type TeamDraft } from './useTeamDraft';

export const ACTIVITY_MODE_CODE: Record<ActivityMode, TeamActivityMode> = {
  온라인: 'ONLINE',
  오프라인: 'OFFLINE',
  '온·오프 혼합': 'HYBRID',
};

export const MEETING_PLACE_CODE: Record<string, TeamMeetingPlace | undefined> = {
  교내: 'CAMPUS',
  '서울 전체': 'SEOUL',
  수도권: 'METROPOLITAN_AREA',
  상관없음: 'ANYWHERE',
};

export const COLLABORATION_TOOL_CODE: Record<string, TeamCollaborationTool | undefined> = {
  디스코드: 'DISCORD',
  줌: 'ZOOM',
  '구글 밋': 'GOOGLE_MEET',
  노션: 'NOTION',
  슬랙: 'SLACK',
};

export function toCreateTeamRequest(
  draft: TeamDraft,
  competitionId: number,
  roleOptions: TeamRoleOptions,
): CreateTeamRequest {
  if (!draft.myPosition || !draft.mode) {
    throw new Error('팀 작성 내용이 완성되지 않았어요.');
  }

  const activityMode = ACTIVITY_MODE_CODE[draft.mode];
  const usesPlace = activityMode !== 'ONLINE';
  const usesTools = activityMode !== 'OFFLINE';

  const meetingPlace = draft.place ? MEETING_PLACE_CODE[draft.place] : undefined;
  if (usesPlace && !meetingPlace) throw new Error(`알 수 없는 회의 장소예요: ${draft.place}`);

  const collaborationTools = draft.tools.map((tool) => {
    const code = COLLABORATION_TOOL_CODE[tool];
    if (!code) throw new Error(`알 수 없는 협업 도구예요: ${tool}`);
    return code;
  });

  const recruitments = TEAM_ROLES.filter((role) => draft.recruitRoles.includes(role)).flatMap(
    (role) =>
      roleOptions[role].flatMap(({ code }) => {
        const requiredCount = draft.recruit[recruitKey(role, code)] ?? 0;
        return requiredCount > 0 ? [{ roleCode: code, requiredCount }] : [];
      }),
  );
  const recruitCount = recruitments.reduce((sum, { requiredCount }) => sum + requiredCount, 0);

  const description = draft.description.trim();

  return {
    competitionId,
    name: draft.name.trim(),
    ...(description ? { description } : {}),
    leaderRoleCode: draft.myPosition,
    activityMode,
    maxMemberCount: recruitCount + 1,
    weeklyMeetingCount: draft.meetings,
    ...(usesPlace ? { meetingPlace } : {}),
    ...(usesTools ? { collaborationTools } : {}),
    recruitments,
    applicationQuestions: draft.questions
      .map((question) => question.trim())
      .filter(Boolean)
      .map((question) => ({ question, required: true })),
  };
}
