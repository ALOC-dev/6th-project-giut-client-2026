import { router } from 'expo-router';
import { Alert } from 'react-native';

import { PortfolioOrderError, useCreatePortfolioItem } from '@/api/portfolio';
import { useAllProfileRoles, useCreateSkillTag, useSkillTags } from '@/api/profile';
import { uploadImage } from '@/api/upload';
import { ErrorView, LoadingView } from '@/components/ui';
import { PortfolioFormScreen } from '@/screens/portfolio-form';
import { toRoleOptions } from '@/screens/profile-edit/roles';

// 새 포트폴리오 추가
// 포트폴리오 편집 화면의 "새 포트폴리오 추가"와 프로필 완성 화면의 "포트폴리오 추가"에서 열려요
// 프로필 완성 화면에서는 그 화면을 이 화면으로 바꿔서 열어서, 돌아갈 화면이 없으면 마이페이지로 가요
const leave = () => (router.canGoBack() ? router.back() : router.replace('/my'));

export default function PortfolioNewRoute() {
  // 선택지는 한 번 받으면 1시간 동안 저장소에 있어서 프로필 편집을 열어 봤다면 바로 보여요
  const roles = useAllProfileRoles();
  const skills = useSkillTags();
  const { mutateAsync: createSkill } = useCreateSkillTag();
  const { mutateAsync: createPortfolio } = useCreatePortfolioItem();

  // 세부 역할과 기술 스택 선택지가 있어야 입력할 수 있어요
  if (!roles.data || !skills.data) {
    if (!roles.isError && !skills.isError) {
      return <LoadingView accessibilityLabel="입력 항목 불러오는 중" />;
    }
    return (
      <ErrorView
        title="입력 항목을 불러오지 못했어요"
        onRetry={() => {
          // 못 받은 쪽만 다시 받아요
          // roles.refetch는 useAllProfileRoles가 만든 함수라 Promise를 돌려주지 않아요 (void 불필요)
          if (!roles.data) roles.refetch();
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
      onClose={leave}
      // 등록 완료를 누르면 고른 사진을 압축해서 올리고 받은 주소로 등록해요
      onUploadPhoto={(localUri) => uploadImage(localUri, 'PORTFOLIO')}
      // 요청만 보내면 성공 시 닫기, 실패 시 안내는 화면이 처리해요
      // 성공하면 내 포트폴리오와 내 프로필을 새로 받아서 마이페이지와 편집 화면에도 보여요
      onSubmit={async (request) => {
        try {
          await createPortfolio(request);
        } catch (error) {
          // 등록은 됐고 순서만 못 맞췄으면 성공으로 닫아요 (실패로 두면 다시 눌러 두 번 등록돼요)
          if (error instanceof PortfolioOrderError) {
            Alert.alert(
              '포트폴리오를 등록했어요',
              '대표 포트폴리오 아래로 순서를 옮기지 못했어요. 포트폴리오 편집에서 확인해 주세요',
            );
            return;
          }
          throw error;
        }
      }}
      onDone={leave}
    />
  );
}
