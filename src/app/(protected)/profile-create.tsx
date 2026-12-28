import { router, Stack, useLocalSearchParams } from 'expo-router';

import { getApiErrorStatus } from '@/api/errors';

import {
  useAllProfileRoles,
  useCreateMyProfile,
  useCreateSkillTag,
  useDepartments,
  useSkillTags,
} from '@/api/profile';
import { uploadImage } from '@/api/upload';
import { ErrorView, LoadingView } from '@/components/ui';
import { ProfileCreateScreen } from '@/screens/profile-create';
import { toRoleOptions } from '@/screens/profile-edit';

export default function ProfileCreateRoute() {
  // next=team: 초대받아 팀에 합류한 뒤 왔어요. 다 만들거나 나가면 내 팀으로 가요
  const { next } = useLocalSearchParams<{ next?: string }>();
  const afterRoute = next === 'team' ? '/team' : '/';
  // 선택지는 한 번 받으면 1시간 동안 저장소에 있어서 다음부터는 바로 보여요
  const departments = useDepartments();
  const roles = useAllProfileRoles();
  const skills = useSkillTags();
  const { mutateAsync: createSkill } = useCreateSkillTag();
  const { mutateAsync: createProfile } = useCreateMyProfile();

  // 단계 중간에 목록이 비어 보이지 않게, 선택지(학과, 세부 역할, 기술 스택)를 모두 받은 뒤에 시작해요
  if (!departments.data || !roles.data || !skills.data) {
    if (!departments.isError && !roles.isError && !skills.isError) {
      return <LoadingView accessibilityLabel="프로필 만들기 준비 중" />;
    }
    return (
      <ErrorView
        title="프로필 만들기를 준비하지 못했어요"
        onRetry={() => {
          if (!departments.data) void departments.refetch();
          roles.refetch();
          if (!skills.data) void skills.refetch();
        }}
        retryAccessibilityLabel="프로필 만들기 다시 준비하기"
      />
    );
  }

  return (
    <>
      {/* 쓰던 내용이 날아가지 않게 쓸어서 뒤로 가기는 막아요 */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      <ProfileCreateScreen
        colleges={departments.data}
        roleOptions={toRoleOptions(roles.data)}
        skillOptions={skills.data}
        // 새 기술은 지금 고른 세부 역할과 연결돼요 (같은 이름이 있으면 서버가 기존 태그를 돌려줘요)
        onCreateSkill={async (name, relatedRoleCodes) => {
          const { skill } = await createSkill({ name, relatedRoleCodes });
          return skill;
        }}
        // 만들기를 누르면 고른 사진을 압축해서 올리고 받은 주소로 만들어요
        onUploadPhoto={(localUri) => uploadImage(localUri, 'PROFILE')}
        // 성공하면 useCreateMyProfile이 저장소를 새 프로필로 바꿔서 마이페이지, 홈에도 바로 보여요
        // 이미 프로필이 있는 경우(409)는 useCreateMyProfile이 성공으로 처리해요
        onCreateProfile={async (request) => {
          try {
            await createProfile(request);
            return 'created';
          } catch (error) {
            // 학교 인증을 안 한 계정은 만들 수 없어요 (서버는 비활성 계정에도 403을 줘요)
            if (getApiErrorStatus(error) === 403) return 'verification-required';
            throw error;
          }
        }}
        onPressVerify={() => router.replace('/student-verify')}
        // 들어온 화면으로 돌아가요. 학생 인증 직후처럼 돌아갈 화면이 없으면 홈으로 (초대 합류 뒤면 내 팀으로)
        // 이름을 입력했으면 화면을 떠나기 전에 프로필 만들기 화면이 확인 창을 띄워요
        onPressExit={() =>
          next !== 'team' && router.canGoBack() ? router.back() : router.replace(afterRoute)
        }
        onPressPortfolio={() => router.replace('/portfolio/new')}
        onPressHome={() => router.replace(afterRoute)}
        homeLabel={next === 'team' ? '내 팀 보기' : undefined}
      />
    </>
  );
}
