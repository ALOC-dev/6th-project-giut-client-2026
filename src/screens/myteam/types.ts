import type { ApplicationCardData } from '@/components/application';

export type TeamKind = 'pending' | 'leader' | 'member' | 'ended';

export type Team = {
  id: string;
  teamId: number;
  kind: TeamKind;
  role: string;
  name: string;
  contest: string;
  filled: number;
  total: number;
  recruiting: boolean;
  applicationId?: number;
  newCount?: number;
};

export type TeamFilter = 'all' | 'leader' | 'member' | 'pending';

export type Application = ApplicationCardData;

export type Applicant = Application & {
  id: string;
  applicationId: number;
  roleCode: string;
  appliedAt: string;
};

export type Member = {
  id: string;
  name: string;
  role: string;
  field: string;
  isLeader?: boolean;
  isMe?: boolean;
};

export type ApplicantDecision = 'accepted' | 'rejected';

export const VISIBLE_TEAM_LIMIT = 3;

export const matchesTeamFilter = (team: Team, filter: TeamFilter) =>
  filter === 'all' || team.kind === filter;

// 지원 중 → 새 지원자가 있는 팀 → 나머지 순서예요. 같은 순서끼리는 받은 순서를 지켜요
export const teamPriority = (team: Team) => (team.kind === 'pending' ? 0 : team.newCount ? 1 : 2);
