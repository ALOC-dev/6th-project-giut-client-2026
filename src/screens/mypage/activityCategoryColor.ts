import type { ActivityCategory } from '@/api/profile';
import { color, role } from '@/theme';

// 활동 이력 카테고리 색 (마이페이지 배지, 활동 이력 추가 화면의 고른 카테고리)
export const ACTIVITY_CATEGORY_COLOR: Record<ActivityCategory, { tint: string; text: string }> = {
  AWARD: role.mkt,
  EXTERNAL_ACTIVITY: role.design,
  CLUB: { tint: color.lineSoft, text: color.textSecondary },
  INTERNSHIP: role.plan,
  CERTIFICATION: role.dev,
};
