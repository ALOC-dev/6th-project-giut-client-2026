import type {
  MyTeam,
  MyTeamApplication,
  ReceivedTeamApplication,
  TeamApplication,
  TeamDayOfWeek,
  TeamMeetingAvailability,
  TeamMeetingTimeSlot,
  TeamMember,
} from '@/api/team';
import type { RoleLookup } from '@/screens/contest-detail/recruitingTeam';
import { ROLE_LABEL } from '@/screens/teams/team';

import type { Applicant, Application, Member, Team } from './types';

const DAY_COUNT = 7;

const TIME_SLOT_ROW: Record<TeamMeetingTimeSlot, number> = {
  MORNING: 0,
  AFTERNOON: 1,
  EVENING: 2,
};

/** 회의 시간표의 열 순서(월~일)예요. */
const DAY_COLUMN: Record<TeamDayOfWeek, number> = {
  MONDAY: 0,
  TUESDAY: 1,
  WEDNESDAY: 2,
  THURSDAY: 3,
  FRIDAY: 4,
  SATURDAY: 5,
  SUNDAY: 6,
};

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * 공모전 접수가 끝났는지 봐요.
 * 마감 시각이 없거나(상시 모집) 읽을 수 없으면 끝나지 않은 것으로 봐요.
 */
export function isApplicationClosed(applicationEndAt: string | null | undefined, now: number) {
  if (!applicationEndAt) return false;
  const endAt = new Date(applicationEndAt).getTime();
  return !Number.isNaN(endAt) && endAt <= now;
}

/** 내 팀 목록. 지원 대기 중인 팀을 먼저 두고, 접수가 끝난 공모전의 팀은 빼요. */
export function toMyTeamList(
  teams: MyTeam[],
  applications: MyTeamApplication[],
  now: number,
): Team[] {
  const joined: Team[] = teams
    .filter((team) => !isApplicationClosed(team.competitionApplicationEndAt, now))
    .map((team) => {
      const leader = team.myRole === 'LEADER';
      return {
        id: String(team.teamId),
        teamId: team.teamId,
        kind: team.status === 'ARCHIVED' ? 'ended' : leader ? 'leader' : 'member',
        role: leader ? '팀장' : '팀원',
        name: team.name,
        contest: team.competitionTitle,
        filled: team.currentMemberCount,
        total: team.maxMemberCount,
        recruiting: team.status === 'RECRUITING',
        newCount:
          leader && team.pendingApplicationCount > 0 ? team.pendingApplicationCount : undefined,
      };
    });
  const joinedIds = new Set(teams.map((team) => team.teamId));

  const pending: Team[] = applications.flatMap((application) => {
    const { team } = application;
    if (application.status !== 'PENDING' || !team || joinedIds.has(application.teamId)) return [];
    if (isApplicationClosed(team.competitionApplicationEndAt, now)) return [];
    return [
      {
        id: String(application.teamId),
        teamId: application.teamId,
        kind: 'pending',
        role: '지원 대기',
        name: team.name,
        contest: team.competitionTitle,
        filled: team.currentMemberCount,
        total: team.maxMemberCount,
        recruiting: team.status === 'RECRUITING',
        applicationId: application.applicationId,
      },
    ];
  });

  return [...pending, ...joined];
}

/**
 * 회의 시간표에서 칠할 칸을 구해요.
 * 요일별 시간대가 있으면 그대로 쓰고, 요일 정보가 없는 예전 지원서만 시간대를 모든 요일에 칠해요.
 */
export function toAvailableCells(
  timeSlots: TeamMeetingTimeSlot[],
  availability: TeamMeetingAvailability[] = [],
) {
  if (availability.length > 0) {
    const cells = new Set(
      availability.flatMap(({ dayOfWeek, timeSlots: slots }) =>
        slots.map((slot) => TIME_SLOT_ROW[slot] * DAY_COUNT + DAY_COLUMN[dayOfWeek]),
      ),
    );
    return [...cells].sort((a, b) => a - b);
  }

  return [...new Set(timeSlots)]
    .map((slot) => TIME_SLOT_ROW[slot])
    .sort((a, b) => a - b)
    .flatMap((row) => Array.from({ length: DAY_COUNT }, (_, day) => row * DAY_COUNT + day));
}

export function toApplicationCard(
  application: TeamApplication,
  name: string,
  roles: RoleLookup,
): Application {
  const role = roles.get(application.roleCode);
  return {
    name,
    position: role?.name ?? application.roleCode,
    field: ROLE_LABEL[role?.role ?? 'dev'],
    hours: application.weeklyAvailableHours ?? null,
    availableSlots: toAvailableCells(
      application.meetingTimeSlots ?? [],
      application.meetingAvailability ?? [],
    ),
    answers: [...application.answers]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((answer, index) => ({
        tag: `팀장 질문 ${index + 1}`,
        question: answer.question,
        answer: answer.answer,
      })),
  };
}

export function formatAppliedAt(appliedAt: string, now: number = Date.now()) {
  const time = new Date(appliedAt).getTime();
  if (Number.isNaN(time)) return '';
  const elapsed = Math.max(0, now - time);
  if (elapsed < MINUTE) return '방금';
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}분 전`;
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)}시간 전`;
  if (elapsed < 2 * DAY) return '어제';
  const date = new Date(time);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

export function toApplicants(
  applications: ReceivedTeamApplication[],
  roles: RoleLookup,
  now: number = Date.now(),
): Applicant[] {
  return [...applications]
    .filter((application) => application.status === 'PENDING')
    .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime())
    .map((application) => ({
      ...toApplicationCard(application, application.applicantNickname ?? '지원자', roles),
      id: String(application.applicationId),
      applicationId: application.applicationId,
      roleCode: application.roleCode,
      appliedAt: formatAppliedAt(application.appliedAt, now),
    }));
}

export function toMembers(members: TeamMember[], myUserId: number | null): Member[] {
  return members
    .filter((member) => member.status === 'ACTIVE')
    .sort((a, b) => Number(b.role === 'LEADER') - Number(a.role === 'LEADER'))
    .map((member) => ({
      id: String(member.teamMemberId),
      name: member.nickname,
      role: member.roleName ?? member.primaryRoleName ?? '',
      field: member.primaryRoleName ?? '',
      isLeader: member.role === 'LEADER',
      isMe: myUserId !== null && member.userId === myUserId,
    }));
}
