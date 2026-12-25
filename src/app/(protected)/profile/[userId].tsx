import { router, useLocalSearchParams } from 'expo-router';

import { createPersonalChatRoom } from '@/api/chatApi';
import { getApiErrorStatus } from '@/api/errors';
import { usePublicProfile } from '@/api/profile';
import { ErrorView, LoadingView } from '@/components/ui';
import { toChatField } from '@/screens/chat';
import { getPrimaryRoleKey } from '@/screens/mypage';

import { UserProfileNotFoundScreen, UserProfileScreen } from '@/screens/user-profile';

// 주소의 userId는 글자라서 숫자로 바꿔요. 숫자가 아니면 없는 프로필로 봐요
function toUserId(value?: string | string[]) {
  const raw = Array.isArray(value) ? value[0] : value;
  const userId = Number(raw);
  return Number.isInteger(userId) && userId > 0 ? userId : undefined;
}

export default function UserProfileRoute() {
  const params = useLocalSearchParams<{ userId?: string | string[] }>();
  const userId = toUserId(params.userId);

  // 잘못된 주소면 서버에 묻지 않아요. 컴포넌트를 나눠서 조회는 userId가 있을 때만 해요
  if (userId === undefined) return <UserProfileNotFoundScreen />;
  return <UserProfile userId={userId} />;
}

function UserProfile({ userId }: { userId: number }) {
  const { data: detail, error, isError, refetch } = usePublicProfile(userId);

  // 아직 데이터가 없을 때만 로딩 / 실패 화면
  if (!detail) {
    if (!isError) return <LoadingView accessibilityLabel="프로필 불러오는 중" />;
    // 없는 사용자, 비공개 프로필, 차단 관계는 서버가 404를 줘요. 다시 시도해도 같아서 없는 프로필로 보여줘요
    if (getApiErrorStatus(error) === 404) return <UserProfileNotFoundScreen />;
    return (
      <ErrorView
        title="프로필을 불러오지 못했어요"
        onRetry={() => void refetch()}
        retryAccessibilityLabel="프로필 다시 불러오기"
      />
    );
  }

  return (
    <UserProfileScreen
      key={userId}
      detail={detail}
      // TODO: 공유 / 신고 / 차단 메뉴 추가
      onPressMore={() => {}}
      // TODO: 팀 제안 화면이 생기면 이동
      onPressPropose={() => {}}
      onPressMessage={async () => {
        const room = await createPersonalChatRoom(userId);
        router.push({
          pathname: '/chat/[id]',
          params: {
            id: String(room.chatRoomId),
            name: detail.nickname,
            field: toChatField(getPrimaryRoleKey(detail.profile)),
            offer: 'false',
          },
        });
      }}
      onPressPortfolio={(item) =>
        router.push({
          pathname: '/portfolio/[id]',
          params: { id: String(item.id), userId: String(userId) },
        })
      }
    />
  );
}
