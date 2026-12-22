import { Redirect, router } from 'expo-router';

import { useMyProfile, useUpdateMyProfile } from '@/api/profile';
import { ErrorView, LoadingView } from '@/components/ui';
import { ProfileEditScreen } from '@/screens/profile-edit';

export default function ProfileEditRoute() {
  const { data: myProfile, isError, refetch } = useMyProfile();
  const { mutateAsync: saveProfile } = useUpdateMyProfile();

  // 마이페이지에서 들어오면 이미 불러온 데이터가 있어서 보통 바로 보여요
  if (!myProfile) {
    if (!isError) return <LoadingView accessibilityLabel="내 프로필 불러오는 중" />;
    return (
      <ErrorView
        title="프로필을 불러오지 못했어요"
        onRetry={() => void refetch()}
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
      onClose={() => router.back()}
      // 요청만 보내면 성공 시 닫기, 실패 시 안내는 화면이 처리해요
      // 성공하면 useUpdateMyProfile이 저장소를 새 프로필로 바꿔서 마이페이지에도 바로 보여요
      onSave={async (request) => {
        await saveProfile(request);
      }}
    />
  );
}
