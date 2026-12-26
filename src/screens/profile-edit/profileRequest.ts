import type { ActivityStatus, Profile, ProfileTag, UpdateMyProfileRequest } from '@/api/profile';

import { fromRoleSelection, type RoleSelection } from './roles';

export type { UpdateMyProfileRequest };

// 편집 화면에서 고치는 값 (이름과 학과는 바꿀 수 없어서 없어요)
export type ProfileForm = {
  grade: number; // 1~4학년, 5 = 5학년+, 6 = 졸업
  activityStatus: ActivityStatus;
  roleSelection: RoleSelection;
  skills: ProfileTag[];
  bio: string;
};

const tagIdsOf = (profile: Profile, type: ProfileTag['type']) =>
  profile.tags.filter((tag) => tag.type === type).map(({ id }) => id);

// 수정 API는 보낸 값으로 통째로 덮어써요
// 그래서 화면에 없는 값(관심 분야, 공개 여부)은 처음 값을 그대로 보내요
// profileImageUrl: 저장할 사진 주소. 사진을 안 바꿨으면 처음 주소, 새로 올렸으면 받은 imageUrl,
// 기본 이미지로 바꿨으면 null이에요. 휴대폰 안의 경로를 넣으면 안 돼요 (다른 사람에게 안 보여요)
// TODO: 백엔드가 부분 수정(PATCH)을 지원하면 화면에서 고친 값만 보내기
export function toUpdateProfileRequest(
  original: Profile,
  form: ProfileForm,
  profileImageUrl: string | null,
): UpdateMyProfileRequest {
  const { primaryRoles, roles } = fromRoleSelection(form.roleSelection);

  return {
    // 화면에서 고친 값
    grade: form.grade,
    activityStatus: form.activityStatus,
    primaryRoles,
    roles,
    bio: form.bio.trim(),
    skillTagIds: form.skills.map(({ id }) => id),
    profileImageUrl,

    // 화면에 없는 값은 처음 값 그대로
    searchable: original.searchable,
    interestTagIds: tagIdsOf(original, 'INTEREST'),
  };
}
