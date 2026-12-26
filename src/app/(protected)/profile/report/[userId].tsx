import { router, useLocalSearchParams } from 'expo-router';

import { getApiErrorStatus } from '@/api/errors';
import { useReportProfile } from '@/api/profile';
import { ProfileReportScreen } from '@/screens/profile-report';
import { parseUserId, UserProfileNotFoundScreen } from '@/screens/user-profile';

export default function ProfileReportRoute() {
  const params = useLocalSearchParams<{ userId?: string | string[] }>();
  const userId = parseUserId(params.userId);

  // 잘못된 주소면 신고할 대상이 없어요. 컴포넌트를 나눠서 신고 훅은 userId가 있을 때만 써요
  if (userId === undefined) return <UserProfileNotFoundScreen />;
  return <ProfileReport userId={userId} />;
}

function ProfileReport({ userId }: { userId: number }) {
  const { mutateAsync: report } = useReportProfile(userId);

  return (
    <ProfileReportScreen
      onSubmit={async (request) => {
        try {
          await report(request);
          return 'submitted';
        } catch (error) {
          // 이미 검토 중인 신고가 있으면 다시 보내도 같아서, 실패 대신 따로 안내해요
          if (getApiErrorStatus(error) === 409) return 'already-reported';
          throw error;
        }
      }}
      onDone={() => router.back()}
    />
  );
}
