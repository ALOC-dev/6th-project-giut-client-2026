import { router, useLocalSearchParams } from 'expo-router';

import { createPersonalChatRoom } from '@/api/chatApi';
import { toChatField } from '@/screens/chat';
import { getPrimaryRoleKey } from '@/screens/mypage';

import {
  getPublicProfile,
  UserProfileNotFoundScreen,
  UserProfileScreen,
} from '@/screens/user-profile';

export default function UserProfileRoute() {
  const params = useLocalSearchParams<{ userId?: string | string[] }>();
  const userId = Array.isArray(params.userId) ? params.userId[0] : params.userId;

  // TODO: API 연결 시 GET /api/profile/{userId}로 교체, 로딩 / 실패 화면 추가
  const detail = userId ? getPublicProfile(userId) : undefined;
  if (!userId || !detail) return <UserProfileNotFoundScreen />;

  return (
    <UserProfileScreen
      key={userId}
      detail={detail}
      // TODO: 공유 / 신고 / 차단 메뉴 추가
      onPressMore={() => {}}
      // TODO: 팀 제안 화면이 생기면 이동
      onPressPropose={() => {}}
      onPressMessage={async () => {
        const room = await createPersonalChatRoom(Number(userId));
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
        router.push({ pathname: '/portfolio/[id]', params: { id: String(item.id), userId } })
      }
    />
  );
}
