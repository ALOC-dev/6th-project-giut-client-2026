import type { ApplyTeamRequest, TeamDetail, TeamMeetingTimeSlot } from '@/api/team';
import type { RoleLookup } from '@/screens/contest-detail/recruitingTeam';
import { ROLE_LABEL, type RoleKey } from '@/screens/teams/team';

import {
  APPLY_DAYS,
  type ApplyQuestion,
  type ApplySlot,
  type ApplyTeam,
  type TeamApplyDraft,
} from './teamApply';

const FALLBACK_ROLE: RoleKey = 'dev';

const MEETING_TIME_SLOTS: TeamMeetingTimeSlot[] = ['MORNING', 'AFTERNOON', 'EVENING'];

export function toApplyTeam(detail: TeamDetail, roles: RoleLookup): ApplyTeam {
  const teamId = String(detail.teamId);
  const roleOf = (code: string | null) => (code && roles.get(code)?.role) || FALLBACK_ROLE;
  const nameOf = (code: string) => roles.get(code)?.name ?? code;

  const leaderRole = roleOf(detail.leaderRoleCode);
  const slots: ApplySlot[] = [
    {
      id: `${teamId}-leader`,
      role: leaderRole,
      label: `팀장 · ${ROLE_LABEL[leaderRole]}`,
      filled: true,
    },
  ];

  detail.recruitments.forEach(({ recruitmentId, roleCode, requiredCount, filledCount }) => {
    for (let index = 0; index < Math.max(requiredCount, filledCount); index += 1) {
      slots.push({
        id: `${recruitmentId}-${index + 1}`,
        role: roleOf(roleCode),
        label: nameOf(roleCode),
        filled: index < filledCount,
        roleCode,
      });
    }
  });

  return { id: teamId, name: detail.name, slots };
}

export function toApplyQuestions(detail: TeamDetail): ApplyQuestion[] {
  return [...detail.applicationQuestions]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map(({ questionId, question, required }) => ({
      id: String(questionId),
      question,
      required,
    }));
}

export function canApplyTeam(detail: TeamDetail, team: ApplyTeam) {
  return detail.status === 'RECRUITING' && team.slots.some((slot) => !slot.filled);
}

export function toMeetingTimeSlots(availableSlots: number[]): TeamMeetingTimeSlot[] {
  const rows = new Set(availableSlots.map((index) => Math.floor(index / APPLY_DAYS.length)));
  return MEETING_TIME_SLOTS.filter((_, row) => rows.has(row));
}

export function toApplyTeamRequest(
  draft: TeamApplyDraft,
  team: ApplyTeam,
  questions: ApplyQuestion[],
): ApplyTeamRequest {
  const slot = team.slots.find((item) => item.id === draft.slotId);
  if (!slot?.roleCode || slot.filled) throw new Error('지원할 자리를 찾지 못했어요.');

  return {
    roleCode: slot.roleCode,
    answers: questions.flatMap((question) => {
      const answer = draft.answers[question.id]?.trim();
      return answer ? [{ questionId: Number(question.id), answer }] : [];
    }),
    weeklyAvailableHours: draft.hours,
    meetingTimeSlots: toMeetingTimeSlots(draft.availableSlots),
  };
}
