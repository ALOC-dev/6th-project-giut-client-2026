import type { PrimaryRoleCode } from '../profile/types';

export type TeamActivityMode = 'ONLINE' | 'OFFLINE' | 'HYBRID';
export type TeamMeetingPlace = 'CAMPUS' | 'SEOUL' | 'METROPOLITAN_AREA' | 'ANYWHERE';
export type TeamCollaborationTool = 'DISCORD' | 'ZOOM' | 'GOOGLE_MEET' | 'NOTION' | 'SLACK';
export type TeamStatus = 'RECRUITING' | 'CLOSED' | 'ARCHIVED';

export type TeamRecruitmentRequest = {
  roleCode: string;
  requiredCount: number;
};

export type TeamApplicationQuestionRequest = {
  question: string;
  required: boolean;
};

export type CreateTeamRequest = {
  competitionId: number;
  name: string;
  description?: string;
  leaderRoleCode: string;
  activityMode: TeamActivityMode;
  maxMemberCount: number;
  weeklyMeetingCount: number;
  meetingPlace?: TeamMeetingPlace;
  collaborationTools?: TeamCollaborationTool[];
  recruitments: TeamRecruitmentRequest[];
  applicationQuestions: TeamApplicationQuestionRequest[];
};

/**
 * 팀 정보 수정 (팀장). 모집 분야와 지원서 질문은 바꿀 수 없어요.
 * maxMemberCount는 필수라서 바꾸지 않을 때도 지금 값을 보내요.
 * leaderRoleCode는 생략하면 기존 값을, collaborationTools는 같은 활동 방식이면 생략했을 때 기존 값을 유지해요.
 */
export type UpdateTeamRequest = {
  name: string;
  description?: string;
  activityMode: TeamActivityMode;
  maxMemberCount: number;
  weeklyMeetingCount: number;
  meetingPlace?: TeamMeetingPlace;
  collaborationTools?: TeamCollaborationTool[];
  leaderRoleCode?: string;
};

export type TeamRecruitment = {
  recruitmentId: number;
  roleCode: string;
  requiredCount: number;
  filledCount: number;
};

export type TeamApplicationQuestion = {
  questionId: number;
  question: string;
  required: boolean;
  displayOrder: number;
};

export type CreateTeamResponse = {
  teamId: number;
  competitionId: number;
  leaderUserId: number;
  leaderRoleCode: string | null;
  collaborationTools: TeamCollaborationTool[];
  name: string;
  status: TeamStatus;
  weeklyMeetingCount: number;
  meetingPlace: TeamMeetingPlace | null;
  recruitments: TeamRecruitment[];
  createdAt: string;
  applicationQuestions: TeamApplicationQuestion[];
};

export type TeamSummary = {
  teamId: number;
  competitionId: number;
  leaderUserId: number;
  name: string;
  activityMode: TeamActivityMode;
  maxMemberCount: number;
  currentMemberCount: number;
  status: TeamStatus;
  createdAt: string;
  scrapped: boolean;
  competitionTitle?: string | null; // 스크랩 목록에서만 와요
};

export type TeamPage = {
  teams: TeamSummary[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
};

export type CompetitionTeamListParams = {
  competitionId: number;
  page?: number;
  size?: number;
};

export type TeamDetail = TeamSummary & {
  description: string | null;
  weeklyMeetingCount: number;
  meetingPlace: TeamMeetingPlace | null;
  recruitments: TeamRecruitment[];
  applicationQuestions: TeamApplicationQuestion[];
  leaderRoleCode: string | null;
  collaborationTools: TeamCollaborationTool[];
};

export type TeamScrapResponse = {
  teamId: number;
  scrapped: boolean;
};

export type TeamMeetingTimeSlot = 'MORNING' | 'AFTERNOON' | 'EVENING';

export type TeamDayOfWeek =
  'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

/** 요일 하나에 회의할 수 있는 시간대. */
export type TeamMeetingAvailability = {
  dayOfWeek: TeamDayOfWeek;
  timeSlots: TeamMeetingTimeSlot[];
};

export type TeamApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELED';

export type TeamApplicationAnswerRequest = {
  questionId: number;
  answer: string;
};

export type ApplyTeamRequest = {
  roleCode: string;
  message?: string;
  answers: TeamApplicationAnswerRequest[];
  weeklyAvailableHours?: number;
  meetingTimeSlots?: TeamMeetingTimeSlot[];
  meetingAvailability?: TeamMeetingAvailability[];
};

export type TeamApplicationAnswer = {
  questionId: number;
  question: string;
  answer: string;
  displayOrder: number;
};

export type TeamApplication = {
  applicationId: number;
  teamId: number;
  userId: number;
  roleCode: string;
  assignedRoleCode: string | null;
  rejectionReason: string | null;
  message: string | null;
  status: TeamApplicationStatus;
  appliedAt: string;
  decidedAt: string | null;
  answers: TeamApplicationAnswer[];
  weeklyAvailableHours: number | null;
  meetingTimeSlots: TeamMeetingTimeSlot[];
  /** 요일 정보가 없는 예전 지원서는 빈 배열이에요. */
  meetingAvailability: TeamMeetingAvailability[];
};

export type TeamMemberRole = 'LEADER' | 'MEMBER';

export type MyTeam = {
  teamId: number;
  competitionId: number;
  leaderUserId: number;
  name: string;
  activityMode: TeamActivityMode;
  maxMemberCount: number;
  currentMemberCount: number;
  status: TeamStatus;
  createdAt: string;
  myRole: TeamMemberRole;
  myRoleCode: string | null;
  competitionTitle: string;
  /** 공모전 접수 마감 시각. 상시 모집이면 null이에요. */
  competitionApplicationEndAt: string | null;
  pendingApplicationCount: number;
};

export type AppliedTeam = {
  name: string;
  status: TeamStatus;
  currentMemberCount: number;
  maxMemberCount: number;
  competitionId: number;
  competitionTitle: string;
  /** 공모전 접수 마감 시각. 상시 모집이면 null이에요. */
  competitionApplicationEndAt: string | null;
};

export type MyTeamApplication = TeamApplication & {
  team: AppliedTeam | null;
};

export type ReceivedTeamApplication = TeamApplication & {
  applicantNickname: string | null;
};

export type TeamMember = {
  teamMemberId: number;
  userId: number;
  nickname: string;
  role: TeamMemberRole;
  roleCode: string | null;
  roleName: string | null;
  primaryRole: PrimaryRoleCode | null;
  primaryRoleName: string | null;
  status: 'ACTIVE' | 'LEFT' | 'KICKED';
  joinedAt: string;
};

export type TeamInviteLinkSummary = {
  inviteLinkId: number;
  roleCode: string;
  expiresAt: string;
};

export type TeamInviteLink = TeamInviteLinkSummary & {
  inviteUrl: string;
};

// POST /api/teams/{teamId}/invitations 요청. 팀장이 다른 사람에게 합류를 제안해요
export type CreateTeamInvitationRequest = {
  inviteeUserId: number;
  roleCode: string;
  // 최대 500자
  message?: string;
};

// POST /api/teams/{teamId}/invite-links/preview 응답
export type TeamInvitePreview = {
  teamId: number;
  teamName: string;
  roleCode: string;
  expiresAt: string;
  // 지금 이 사용자가 합류할 수 있는지 (모집 상태·정원·참여 이력은 수락할 때 다시 검사해요)
  joinable: boolean;
};

// POST /api/teams/{teamId}/invite-links/accept 응답
export type TeamInviteJoin = {
  teamId: number;
  teamMemberId: number;
  roleCode: string;
};
