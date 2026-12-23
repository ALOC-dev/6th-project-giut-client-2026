// 화면 전체를 불러오지 않도록 index 대신 파일에서 바로 가져와요 (테스트에서도 쓰여요)
import type { PrimaryRoleCode } from '@/api/profile';
import { getRoleKey, type CodeName, type Profile } from '@/screens/mypage/myProfile';
import type { RoleKey } from '@/screens/teams';
import { role } from '@/theme';

// 세부 역할은 큰 역할에 상관없이 합쳐서 최대 3개. 처음 고른 세부 역할이 프로필 색을 정해요
export const MAX_DETAIL_ROLES = 3;

export const ROLE_KEYS: RoleKey[] = ['dev', 'design', 'plan', 'mkt'];

// 큰 역할의 API 코드
const PRIMARY_ROLE_CODE: Record<RoleKey, PrimaryRoleCode> = {
  dev: 'DEVELOPMENT',
  design: 'DESIGN',
  plan: 'PLANNING',
  mkt: 'MARKETING',
};

export type RoleSelection = {
  primaryKeys: RoleKey[]; // 펼친 큰 역할
  roles: string[]; // 고른 세부 역할 코드 (고른 순서)
};

// 큰 역할별로 고를 수 있는 세부 역할
export type RoleOptions = Record<RoleKey, CodeName[]>;

// 서버의 큰 역할 코드별 목록(DEVELOPMENT 등) → 화면의 큰 역할 키별 목록(dev 등)
export function toRoleOptions(rolesByCode: Record<PrimaryRoleCode, CodeName[]>): RoleOptions {
  return {
    dev: rolesByCode[PRIMARY_ROLE_CODE.dev],
    design: rolesByCode[PRIMARY_ROLE_CODE.design],
    plan: rolesByCode[PRIMARY_ROLE_CODE.plan],
    mkt: rolesByCode[PRIMARY_ROLE_CODE.mkt],
  };
}

// 프로필의 큰 역할과, 세부 역할이 속한 큰 역할을 펼친 채로 시작해요
export function toRoleSelection(profile: Profile): RoleSelection {
  const roles = profile.roles.map(({ code }) => code).slice(0, MAX_DETAIL_ROLES);
  const primaryKeys = ROLE_KEYS.filter(
    (key) =>
      profile.primaryRoles.some(({ code }) => code === PRIMARY_ROLE_CODE[key]) ||
      roles.some((code) => getRoleKey(code) === key),
  );
  return { primaryKeys, roles };
}

// 저장할 때 API 모양으로 바꿔요
export function fromRoleSelection({ primaryKeys, roles }: RoleSelection) {
  return {
    primaryRoles: primaryKeys.map((key) => PRIMARY_ROLE_CODE[key]),
    roles,
  };
}

// 사진이 없을 때 기본 프로필 색. 처음 고른 세부 역할의 색이고,
// 세부 역할이 없으면 처음 펼친 큰 역할, 그것도 없으면 개발 색이에요 (프로필 카드와 같은 규칙)
export function getProfileTone({ primaryKeys, roles }: RoleSelection) {
  const key = (roles[0] && getRoleKey(roles[0])) || primaryKeys[0] || 'dev';
  return role[key];
}
