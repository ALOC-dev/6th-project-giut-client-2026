import type {
  ApplyTeamRequest,
  TeamApplication,
  TeamDayOfWeek,
  TeamDetail,
  TeamMeetingAvailability,
  TeamMeetingTimeSlot,
} from '@/api/team';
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

/** 회의 시간표의 열 순서(월~일)와 같아요. */
const MEETING_DAYS: TeamDayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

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

/** 이 팀에 결과를 기다리는 내 지원서가 있는지. 있으면 다시 지원할 수 없어요 (서버가 409로 막아요) */
export function hasPendingApplication(
  applications: readonly Pick<TeamApplication, 'teamId' | 'status'>[],
  teamId: number,
) {
  return applications.some(
    (application) => application.teamId === teamId && application.status === 'PENDING',
  );
}

export function toMeetingTimeSlots(availableSlots: number[]): TeamMeetingTimeSlot[] {
  const rows = new Set(availableSlots.map((index) => Math.floor(index / APPLY_DAYS.length)));
  return MEETING_TIME_SLOTS.filter((_, row) => rows.has(row));
}

/** 시간표에서 고른 칸을 요일별 시간대로 묶어요. 고른 칸이 없는 요일은 빼요. */
export function toMeetingAvailability(availableSlots: number[]): TeamMeetingAvailability[] {
  const picked = new Set(availableSlots);
  return MEETING_DAYS.flatMap((dayOfWeek, column) => {
    const timeSlots = MEETING_TIME_SLOTS.filter((_, row) =>
      picked.has(row * APPLY_DAYS.length + column),
    );
    return timeSlots.length > 0 ? [{ dayOfWeek, timeSlots }] : [];
  });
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
    meetingAvailability: toMeetingAvailability(draft.availableSlots),
  };
}
