import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import {
  useDeletePortfolioItem,
  useMyPortfolioItems,
  useUpdatePortfolioItem,
} from '@/api/portfolio';
import type { PortfolioItem } from '@/api/profile';
import { useAllProfileRoles, useCreateSkillTag, useSkillTags } from '@/api/profile';
import { uploadImage } from '@/api/upload';
import { ErrorView, LoadingView } from '@/components/ui';
import { PortfolioNotFoundScreen } from '@/screens/portfolio-detail';
import { PortfolioFormScreen, toPortfolioForm } from '@/screens/portfolio-form';
import { toRoleOptions } from '@/screens/profile-edit/roles';

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

// 돌아갈 화면이 없으면(주소로 바로 연 경우) 마이페이지로 가요
const leave = () => (router.canGoBack() ? router.back() : router.replace('/my'));

// 포트폴리오 수정
// 포트폴리오 상세의 수정 버튼과 포트폴리오 편집 화면의 항목(from=edit)에서 열려요
// 수정은 전체를 바꾸는 요청이라, 저장해 둔 목록이 있어도 화면을 열 때 서버에서 새로 받은 값으로 채워요
// 다른 기기에서 바꾼 내용을 오래된 값으로 덮어쓰지 않게 하려는 거예요
export default function PortfolioModifyRoute() {
  const params = useLocalSearchParams<{ id?: string | string[]; from?: string | string[] }>();
  const id = first(params.id);
  // 포트폴리오 편집 화면에서 왔는지 (삭제한 뒤 돌아갈 곳이 달라요)
  const fromEdit = first(params.from) === 'edit';
  const portfolios = useMyPortfolioItems();
  // 선택지는 한 번 받으면 1시간 동안 저장소에 있어서 프로필 편집을 열어 봤다면 바로 보여요
  const roles = useAllProfileRoles();
  const skills = useSkillTags();
  const { mutateAsync: createSkill } = useCreateSkillTag();
  const { mutateAsync: updatePortfolio } = useUpdatePortfolioItem();
  const { mutateAsync: deletePortfolio } = useDeletePortfolioItem();

  const found = portfolios.data?.find((it) => String(it.id) === id);
  // 마지막으로 찾은 항목. 삭제에 성공하면 목록에서 바로 빠지는데,
  // 화면이 닫힐 때까지 "없는 포트폴리오"로 바뀌지 않고 폼을 그대로 두려고 기억해요
  const [lastFound, setLastFound] = useState<PortfolioItem | undefined>(found);
  if (found && found !== lastFound) setLastFound(found);
  const [deleted, setDeleted] = useState(false);

  // 목록을 새로 받고, 세부 역할과 기술 스택 선택지까지 있어야 입력할 수 있어요
  // 새로 받기에 실패하면 저장해 둔 목록이 있어도 열지 않아요
  const loaded =
    deleted ||
    (portfolios.isFetchedAfterMount &&
      !portfolios.isError &&
      !!portfolios.data &&
      !!roles.data &&
      !!skills.data);
  if (!loaded) {
    if (!portfolios.isError && !roles.isError && !skills.isError) {
      return <LoadingView accessibilityLabel="포트폴리오 불러오는 중" />;
    }
    return (
      <ErrorView
        title="포트폴리오를 불러오지 못했어요"
        onRetry={() => {
          // 못 받은 쪽만 다시 받아요
          if (portfolios.isError) void portfolios.refetch();
          // roles.refetch는 useAllProfileRoles가 만든 함수라 Promise를 돌려주지 않아요 (void 불필요)
          if (!roles.data) roles.refetch();
          if (!skills.data) void skills.refetch();
        }}
        retryAccessibilityLabel="포트폴리오 다시 불러오기"
      />
    );
  }

  const item = found ?? (deleted ? lastFound : undefined);
  if (!item || !roles.data || !skills.data) return <PortfolioNotFoundScreen />;

  const roleOptions = toRoleOptions(roles.data);

  return (
    <PortfolioFormScreen
      // 다른 포트폴리오로 바뀌면 처음 값부터 다시 채워요
      key={item.id}
      title="포트폴리오 수정"
      submitLabel="수정 완료"
      initialForm={toPortfolioForm(item, roleOptions)}
      roleOptions={roleOptions}
      skillOptions={skills.data}
      // 새 기술은 지금 고른 세부 역할과 연결돼요 (같은 이름이 있으면 서버가 기존 태그를 돌려줘요)
      onCreateSkill={async (name, relatedRoleCodes) => {
        const { skill } = await createSkill({ name, relatedRoleCodes });
        return skill;
      }}
      onClose={leave}
      // 새로 고른 사진만 압축해서 올려요. 원래 있던 사진은 주소를 그대로 보내요
      onUploadPhoto={(localUri) => uploadImage(localUri, 'PORTFOLIO')}
      // 성공하면 내 포트폴리오 목록의 이 항목을 바로 바꿔서 상세와 마이페이지에도 보여요
      // 공개 여부와 순서는 바꾸지 않아요
      onSubmit={async (request) => {
        await updatePortfolio({ portfolioItemId: item.id, request });
      }}
      onDone={leave}
      // 상세에서 왔으면 이 화면과 상세 화면을 함께 닫고 마이페이지로 가요
      // 편집 화면에서 왔으면 편집 화면으로 돌아가요 (편집 중이던 공개 설정을 잃지 않게)
      onDelete={async () => {
        setDeleted(true);
        try {
          await deletePortfolio(item.id);
        } catch (error) {
          setDeleted(false);
          throw error;
        }
      }}
      onDeleted={() => (fromEdit ? leave() : router.dismissTo('/my'))}
    />
  );
}
