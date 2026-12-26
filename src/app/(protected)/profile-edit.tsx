import { Redirect, router } from 'expo-router';

import {
  useAllProfileRoles,
  useCreateSkillTag,
  useMyProfile,
  useSkillTags,
  useUpdateMyProfile,
} from '@/api/profile';
import { uploadImage } from '@/api/upload';
import { ErrorView, LoadingView } from '@/components/ui';
import { ProfileEditScreen, toRoleOptions } from '@/screens/profile-edit';

export default function ProfileEditRoute() {
  const { data: myProfile, isError, refetch } = useMyProfile();
  // 선택지는 한 번 받으면 1시간 동안 저장소에 있어서 다음부터는 바로 보여요
  const roles = useAllProfileRoles();
  const skills = useSkillTags();
  const { mutateAsync: saveProfile } = useUpdateMyProfile();
  const { mutateAsync: createSkill } = useCreateSkillTag();

  // 마이페이지에서 들어오면 이미 불러온 데이터가 있어서 보통 바로 보여요
  // 프로필과 선택지(세부 역할, 기술 스택)가 모두 있어야 편집할 수 있어요
  if (!myProfile || !roles.data || !skills.data) {
    if (!isError && !roles.isError && !skills.isError) {
      return <LoadingView accessibilityLabel="내 프로필 불러오는 중" />;
    }
    return (
      <ErrorView
        title="프로필을 불러오지 못했어요"
        onRetry={() => {
          if (!myProfile) void refetch();
          roles.refetch();
          if (!skills.data) void skills.refetch();
        }}
        retryAccessibilityLabel="내 프로필 다시 불러오기"
      />
    );
  }

  const { profile } = myProfile;

  // 프로필이 없으면 편집할 게 없어서 마이페이지로
  if (!profile) return <Redirect href="/my" />;

  return (
    <ProfileEditScreen
      key={profile.userId}
      profile={profile}
      roleOptions={toRoleOptions(roles.data)}
      skillOptions={skills.data}
      // 새 기술은 지금 고른 세부 역할과 연결돼요 (같은 이름이 있으면 서버가 기존 태그를 돌려줘요)
      onCreateSkill={async (name, relatedRoleCodes) => {
        const { skill } = await createSkill({ name, relatedRoleCodes });
        return skill;
      }}
      onClose={() => router.back()}
      // 저장하기를 누르면 새로 고른 사진을 압축해서 올리고 받은 주소로 저장해요
      onUploadPhoto={(localUri) => uploadImage(localUri, 'PROFILE')}
      // 요청만 보내면 성공 시 닫기, 실패 시 안내는 화면이 처리해요
      // 성공하면 useUpdateMyProfile이 저장소를 새 프로필로 바꿔서 마이페이지에도 바로 보여요
      onSave={async (request) => {
        await saveProfile(request);
      }}
    />
  );
}
