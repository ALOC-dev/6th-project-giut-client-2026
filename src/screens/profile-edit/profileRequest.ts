import type { ActivityStatus, Profile, ProfileTag, UpdateMyProfileRequest } from '@/api/profile';

import { toApiGrade } from './grades';
import { fromRoleSelection, type RoleSelection } from './roles';

export type { UpdateMyProfileRequest };

// 편집 화면에서 고치는 값
export type ProfileForm = {
  name: string;
  department: string;
  grade: number; // 화면 값 (5 = 5학년+, 6 = 졸업)
  activityStatus: ActivityStatus;
  roleSelection: RoleSelection;
  skills: ProfileTag[];
  bio: string;
};

const tagIdsOf = (profile: Profile, type: ProfileTag['type']) =>
  profile.tags.filter((tag) => tag.type === type).map(({ id }) => id);

// 수정 API는 보낸 값으로 통째로 덮어써요
// 그래서 화면에 없는 값(관심 분야, 공개 여부, 사진)은 처음 값을 그대로 보내요
// TODO: 이름과 학과는 수정 API에 없어서 화면에서 고쳐도 보내지 않아요. 백엔드가 지원하면 맞추기
// TODO: 백엔드가 부분 수정(PATCH)을 지원하면 화면에서 고친 값만 보내기
export function toUpdateProfileRequest(
  original: Profile,
  form: ProfileForm,
): UpdateMyProfileRequest {
  const { primaryRoles, roles } = fromRoleSelection(form.roleSelection);

  return {
    // 화면에서 고친 값
    grade: toApiGrade(form.grade),
    activityStatus: form.activityStatus,
    primaryRoles,
    roles,
    bio: form.bio.trim(),
    skillTagIds: form.skills.map(({ id }) => id),

    // 화면에 없는 값은 처음 값 그대로
    profileImageUrl: original.profileImageUrl,
    searchable: original.searchable,
    interestTagIds: tagIdsOf(original, 'INTEREST'),
  };
}
