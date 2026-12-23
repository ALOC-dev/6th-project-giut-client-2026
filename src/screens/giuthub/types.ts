import type {
  ActivityStatus,
  PrimaryRoleCode,
  PublicProfileListParams,
  PublicProfileSummary,
} from '@/api/profile';
import { color } from '@/theme';

export const ROLES = ['개발', '디자인', '기획', '마케팅'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_COLOR: Record<Role, { main: string; tint: string; text: string }> = {
  개발: { main: color.roleDev, tint: color.roleDevTint, text: color.roleDevText },
  디자인: { main: color.roleDesign, tint: color.roleDesignTint, text: color.roleDesignText },
  기획: { main: color.rolePlan, tint: color.rolePlanTint, text: color.rolePlanText },
  마케팅: { main: color.roleMkt, tint: color.roleMktTint, text: color.roleMktText },
};

const ROLE_CODE: Record<Role, PrimaryRoleCode> = {
  개발: 'DEVELOPMENT',
  디자인: 'DESIGN',
  기획: 'PLANNING',
  마케팅: 'MARKETING',
};

const DEFAULT_ROLE: Role = '기획';

export const GRADES = ['1학년', '2학년', '3학년', '4학년', '5학년+', '졸업생'] as const;
export type Grade = (typeof GRADES)[number];

export const STATUSES = ['팀 찾는 중', '제안 받는 중'] as const;
export type Status = (typeof STATUSES)[number];

const STATUS_CODE: Record<Status, ActivityStatus> = {
  '팀 찾는 중': 'LOOKING_FOR_TEAM',
  '제안 받는 중': 'OPEN_TO_OFFERS',
};

export type Person = {
  id: string;
  name: string;
  dept: string;
  bio: string;
  tags: string[];
  role: Role;
  positions: string[];
  grade: Grade | null;
  status: Status | null;
};

export type HubFilter = {
  role: Role | null;
  depts: string[];
  grades: Grade[];
  status: Status | null;
  query: string;
};

export const EMPTY_HUB_FILTER: HubFilter = {
  role: null,
  depts: [],
  grades: [],
  status: null,
  query: '',
};

export function countHubFilters(filter: HubFilter) {
  return (
    (filter.role ? 1 : 0) + filter.depts.length + filter.grades.length + (filter.status ? 1 : 0)
  );
}

export function matchesHubQuery(person: Person, query: string) {
  const normalized = query.trim().toLocaleLowerCase('ko');
  if (!normalized) return true;

  return [person.name, person.dept, person.bio, person.tags.join(' ')]
    .join(' ')
    .toLocaleLowerCase('ko')
    .includes(normalized);
}

export function toHubQuery(filter: HubFilter): Omit<PublicProfileListParams, 'page'> {
  return {
    primaryRole: filter.role ? ROLE_CODE[filter.role] : undefined,
    activityStatus: filter.status ? STATUS_CODE[filter.status] : undefined,
    grades: filter.grades.map((grade) => GRADES.indexOf(grade) + 1),
    departments: [...filter.depts],
  };
}

const findKey = <K extends string, V>(map: Record<K, V>, value: V) =>
  (Object.keys(map) as K[]).find((key) => map[key] === value);

export function toPerson(profile: PublicProfileSummary): Person {
  const roleCode = profile.primaryRoles?.[0]?.code as PrimaryRoleCode | undefined;

  return {
    id: String(profile.userId),
    name: profile.nickname,
    dept: profile.departmentName,
    bio: profile.bio ?? '',
    tags: (profile.skills ?? []).map((skill) => skill.name),
    role: (roleCode && findKey(ROLE_CODE, roleCode)) || DEFAULT_ROLE,
    positions: [],
    grade: GRADES[profile.grade - 1] ?? null,
    status: findKey(STATUS_CODE, profile.activityStatus) ?? null,
  };
}
