import type { ActivityStatus, CreateMyProfileRequest, ProfileTag } from '@/api/profile';
// 화면 컴포넌트까지 딸려 오지 않게 profile-edit 전체(index)가 아니라 필요한 파일만 불러와요
import type { Department } from '@/screens/profile-edit/colleges';
import { fromRoleSelection, type RoleSelection } from '@/screens/profile-edit/roles';

// 프로필 만들기에서 입력한 값 (학과와 학년은 2단계를 넘어와야 해서 항상 있어요)
export type ProfileCreateForm = {
  name: string;
  department: Department;
  grade: number; // 1~4학년, 5 = 5학년+, 6 = 졸업
  roleSelection: RoleSelection;
  skills: ProfileTag[];
  bio: string;
  activityStatus: ActivityStatus;
};

// profileImageUrl: 올린 사진 주소(imageUrl). 사진을 안 골랐으면 null
export function toCreateProfileRequest(
  form: ProfileCreateForm,
  profileImageUrl: string | null,
): CreateMyProfileRequest {
  const { primaryRoles, roles } = fromRoleSelection(form.roleSelection);

  return {
    nickname: form.name.trim(),
    department: form.department.code,
    grade: form.grade,
    activityStatus: form.activityStatus,
    primaryRoles,
    roles,
    skillTagIds: form.skills.map(({ id }) => id),
    bio: form.bio.trim(),
    profileImageUrl,
    // 기웃허브 검색에 보일지. 켜고 끄는 화면이 없어서 늘 보이게 해요
    // 쉬는 중이면 이 값과 상관없이 서버가 검색에서 빼요
    searchable: true,
    // 관심 분야는 고르는 화면이 아직 없어요
    interestTagIds: [],
  };
}
