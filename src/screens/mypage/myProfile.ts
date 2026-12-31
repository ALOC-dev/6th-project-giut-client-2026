import type { CodeName, Profile } from '@/api/profile';
import type { RoleKey } from '@/screens/teams';

// API 타입은 src/api/profile/types.ts에 있어요. 기존 import 경로를 위해 다시 내보내요
export type {
  ActivityCategory,
  ActivityHistory,
  CodeName,
  MyProfile,
  PortfolioItem,
  Profile,
  ProfileSummary,
  ProfileTag,
  ProfileTagType,
} from '@/api/profile';

// 큰 역할별 세부 역할. 프로필에는 세부 역할을 최대 3개까지 고르고, 첫 번째가 프로필 색을 정해요
// TODO: API 연결 시 GET /api/profile/roles로 교체. 프론트엔드, 백엔드, 데이터 분석 외의 코드는 임시
export const ROLE_CATALOG: Record<RoleKey, CodeName[]> = {
  dev: [
    { code: 'BACKEND_DEVELOPER', name: '백엔드 개발자' },
    { code: 'FRONTEND_DEVELOPER', name: '프론트엔드 개발자' },
    { code: 'MOBILE_DEVELOPER', name: '모바일 개발자' },
    { code: 'DATA_ANALYST', name: '데이터 분석' },
    { code: 'DATA_ENGINEER', name: '데이터 엔지니어' },
    { code: 'AI_ENGINEER', name: 'AI 엔지니어' },
  ],
  design: [
    { code: 'UI_UX_DESIGNER', name: 'UI/UX 디자이너' },
    { code: 'GRAPHIC_DESIGNER', name: '그래픽 디자이너' },
    { code: 'PRODUCT_DESIGNER', name: '프로덕트 디자이너' },
  ],
  plan: [
    { code: 'SERVICE_PLANNER', name: '서비스 기획' },
    { code: 'BUSINESS_PLANNER', name: '사업 기획' },
    { code: 'PROJECT_MANAGER', name: '프로젝트 매니저' },
  ],
  mkt: [
    { code: 'DIGITAL_MARKETER', name: '디지털 마케터' },
    { code: 'CONTENT_MARKETER', name: '콘텐츠 마케터' },
    { code: 'BRAND_MARKETER', name: '브랜드 마케터' },
  ],
};

const ROLE_KEYS = Object.keys(ROLE_CATALOG) as RoleKey[];

const PRIMARY_ROLE_KEY: Record<string, RoleKey | undefined> = {
  DEVELOPMENT: 'dev',
  DESIGN: 'design',
  PLANNING: 'plan',
  MARKETING: 'mkt',
};

// 역할 코드(세부 역할, 큰 역할) → 큰 역할
export function getRoleKey(code: string) {
  return (
    PRIMARY_ROLE_KEY[code] ??
    ROLE_KEYS.find((key) => ROLE_CATALOG[key].some((it) => it.code === code))
  );
}

// 프로필 색을 정하는 큰 역할. 첫 번째 세부 역할 기준, 없으면 대표 역할
export function getPrimaryRoleKey(profile: Pick<Profile, 'roles' | 'primaryRoles'>) {
  const first = profile.roles[0];
  if (first) return getRoleKey(first.code);
  const code = profile.primaryRoles[0]?.code;
  return code ? PRIMARY_ROLE_KEY[code] : undefined;
}
