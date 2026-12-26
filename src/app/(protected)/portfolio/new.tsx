import { router } from 'expo-router';

import { useAllProfileRoles, useCreateSkillTag, useSkillTags } from '@/api/profile';
import { ErrorView, LoadingView } from '@/components/ui';
import { PortfolioFormScreen } from '@/screens/portfolio-form';
import { toRoleOptions } from '@/screens/profile-edit/roles';

// 새 포트폴리오 추가 (포트폴리오 편집 화면의 "새 포트폴리오 추가"에서 열려요)
export default function PortfolioNewRoute() {
  // 선택지는 한 번 받으면 1시간 동안 저장소에 있어서 프로필 편집을 열어 봤다면 바로 보여요
  const roles = useAllProfileRoles();
  const skills = useSkillTags();
  const { mutateAsync: createSkill } = useCreateSkillTag();

  // 세부 역할과 기술 스택 선택지가 있어야 입력할 수 있어요
  if (!roles.data || !skills.data) {
    if (!roles.isError && !skills.isError) {
      return <LoadingView accessibilityLabel="입력 항목 불러오는 중" />;
    }
    return (
      <ErrorView
        title="입력 항목을 불러오지 못했어요"
        onRetry={() => {
          roles.refetch();
          if (!skills.data) void skills.refetch();
        }}
        retryAccessibilityLabel="입력 항목 다시 불러오기"
      />
    );
  }

  return (
    <PortfolioFormScreen
      title="새 포트폴리오 추가"
      submitLabel="등록 완료"
      roleOptions={toRoleOptions(roles.data)}
      skillOptions={skills.data}
      // 새 기술은 지금 고른 세부 역할과 연결돼요 (같은 이름이 있으면 서버가 기존 태그를 돌려줘요)
      onCreateSkill={async (name, relatedRoleCodes) => {
        const { skill } = await createSkill({ name, relatedRoleCodes });
        return skill;
      }}
      onClose={() => router.back()}
    />
  );
}
