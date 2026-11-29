import { Redirect, router } from 'expo-router';

import { MOCK_MY_PROFILE } from '@/screens/mypage';
import { ProfileEditScreen } from '@/screens/profile-edit';

export default function ProfileEditRoute() {
  // TODO: API 연결 시 GET /api/userprofile/me/profile로 교체, 로딩 / 실패 화면 추가
  const profile = MOCK_MY_PROFILE.profile;

  // 프로필이 없으면 편집할 게 없어서 마이페이지로
  if (!profile) return <Redirect href="/my" />;

  return (
    <ProfileEditScreen
      key={profile.userId}
      profile={profile}
      onClose={() => router.back()}
      // 요청만 보내면 성공 시 닫기, 실패 시 안내는 화면이 처리해요
      // TODO: API 연결 시 PUT /api/userprofile/me/profile 요청으로 교체 (useMutation의 mutateAsync)
      onSave={async () => {}}
    />
  );
}
