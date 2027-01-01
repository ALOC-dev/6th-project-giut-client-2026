import { getApiErrorStatus } from '@/api/errors';
import type { SharedProfile } from '@/api/profile';
import type { ProfileCardData } from '@/components/profile/ProfileCard';

// 공유 카드 응답을 마이페이지와 같은 프로필 카드에 넣을 모양으로 바꿔요
// 공유 카드에는 세부 역할이 없어서 큰 역할(개발, 디자인 등)을 그 자리에 보여줘요
export function toSharedProfileCard(shared: SharedProfile): ProfileCardData {
  const primaryRoles = shared.primaryRoles ?? [];
  return {
    nickname: shared.nickname,
    departmentName: shared.departmentName,
    grade: shared.grade,
    activityStatus: shared.activityStatus,
    profileImageUrl: shared.profileImageUrl,
    bio: shared.bio,
    primaryRoles,
    roles: primaryRoles,
    tags: shared.skills ?? [],
  };
}

// 잘못됐거나 만료, 해제된 링크예요. 다시 시도해도 결과가 같아요
export function isSharedProfileGone(error: unknown) {
  const status = getApiErrorStatus(error);
  return status === 400 || status === 404;
}
