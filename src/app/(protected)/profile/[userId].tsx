import { router, useLocalSearchParams, useNavigation } from 'expo-router';

import { createPersonalChatRoom } from '@/api/chatApi';
import { getApiErrorStatus } from '@/api/errors';
import { useBlockUser, usePublicProfile, useRecommendProfile } from '@/api/profile';
import { ErrorView, LoadingView, StatusScreen } from '@/components/ui';
import { useShareProfile } from '@/hooks/useShareProfile';
import { toChatField } from '@/screens/chat';
import { getPrimaryRoleKey } from '@/screens/mypage';

import { parseUserId, UserProfileNotFoundScreen, UserProfileScreen } from '@/screens/user-profile';

// 돌아갈 화면이 없으면(주소로 바로 연 경우) 홈으로 가요
const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function UserProfileRoute() {
  const params = useLocalSearchParams<{ userId?: string | string[] }>();
  const userId = parseUserId(params.userId);

  // 잘못된 주소면 서버에 묻지 않아요. 컴포넌트를 나눠서 조회는 userId가 있을 때만 해요
  if (userId === undefined) return <UserProfileNotFoundScreen />;
  return <UserProfile userId={userId} />;
}

function UserProfile({ userId }: { userId: number }) {
  const { data: detail, error, isError, refetch } = usePublicProfile(userId);
  const { mutateAsync: recommend } = useRecommendProfile(userId);
  const { mutateAsync: block } = useBlockUser(userId);
  const shareProfile = useShareProfile(userId);
  // 차단이나 메시지 방 만들기를 기다리는 사이 화면을 떠났으면, 다른 화면에서 갑자기 이동하지 않게 멈춰요
  const navigation = useNavigation();

  // 아직 데이터가 없을 때만 로딩 / 실패 화면
  if (!detail) {
    // 없는 사용자, 비공개 프로필, 차단 관계는 서버가 404를 줘요. 다시 시도해도 같아서 없는 프로필로 보여줘요
    if (getApiErrorStatus(error) === 404) return <UserProfileNotFoundScreen />;
    return (
      <StatusScreen button="caretLeft" onClose={leave}>
        {!isError ? (
          <LoadingView accessibilityLabel="프로필 불러오는 중" />
        ) : (
          <ErrorView
            title="프로필을 불러오지 못했어요"
            onRetry={() => void refetch()}
            retryAccessibilityLabel="프로필 다시 불러오기"
          />
        )}
      </StatusScreen>
    );
  }

  return (
    <UserProfileScreen
      key={userId}
      userId={userId}
      detail={detail}
      // 지금 추천했으면 취소, 아니면 추천. 화면에는 저장소를 먼저 바꿔서 바로 보여줘요
      onPressRecommend={async () => {
        await recommend(!detail.recommended);
      }}
      // 차단하면 더 이상 볼 수 없는 프로필이라 이전 화면으로 돌아가요
      onPressBlock={async () => {
        await block();
        if (navigation.isFocused()) router.back();
      }}
      onPressShare={() => shareProfile(detail.nickname)}
      onPressReport={() =>
        router.push({ pathname: '/profile/report/[userId]', params: { userId: String(userId) } })
      }
      onPressMessage={async () => {
        const room = await createPersonalChatRoom(userId);
        if (!navigation.isFocused()) return;
        router.push({
          pathname: '/chat/[id]',
          params: {
            id: String(room.chatRoomId),
            name: detail.nickname,
            field: toChatField(getPrimaryRoleKey(detail.profile)),
            userId: String(userId),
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
