import type { role } from '@/theme';

export type RoleKey = keyof typeof role;

export type Member = {
  id: string;
  name: string;
  role: RoleKey;
  position: string;
  isLeader: boolean;
};

export type RecruitingRole = {
  role: RoleKey;
  position: string;
  count: number;
};

export type OperationMethod = 'offline' | 'online' | 'both';

export type ActivityFrequency = '주 1회' | '주 2회' | '주 3회' | '주 4회+';

export type ActivityPlace = '교내' | '서울 전체' | '수도권' | '상관 없음';

export type CooperationTool = '디스코드' | '줌' | '구글 밋' | '노션' | '슬랙';

export type Team = {
  id: string;
  bookmarked?: boolean;
  isMine?: boolean;
  // 결과를 기다리는 내 지원서가 있는 팀이에요. 카드의 지원 버튼을 '지원 완료'로 막아요
  applied?: boolean;
  contestId: string;
  name: string;
  capacity: number;
  // 모집 여부는 팀의 status(RECRUITING / CLOSED)로만 판단해요. 기간이 남거나 정원이 차도 그대로예요
  closed: boolean;
  contestDeadline: string | null; // 팀이 속한 공모전의 접수 마감일 (없으면 상시)
  members: Member[];
  recruitingRoles: RecruitingRole[];
  description: string;
  operationMethod: OperationMethod;
  activityFrequency: ActivityFrequency;
  activityPlace: ActivityPlace;
  cooperationTools: CooperationTool[];
};

export const OPERATION_LABEL: Record<OperationMethod, string> = {
  online: '온라인',
  offline: '오프라인',
  both: '온라인 + 오프라인',
};

export const ROLE_LABEL: Record<RoleKey, string> = {
  dev: '개발',
  design: '디자인',
  plan: '기획',
  mkt: '마케팅',
};

// 세부 포지션별 모집 인원을 큰 역할별로 합쳐요
export function getRecruitingCounts(team: Team) {
  const counts = new Map<RoleKey, number>();
  team.recruitingRoles.forEach(({ role: key, count }) => {
    counts.set(key, (counts.get(key) ?? 0) + count);
  });
  return Array.from(counts, ([key, count]) => ({ role: key, count }));
}

export function isTeamClosed(team: Team) {
  return team.closed;
}
