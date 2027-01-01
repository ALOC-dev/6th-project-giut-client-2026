import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatListScreen, useChatRooms, type OpenedRoom } from '@/screens/chat';
import { LockedTab, LockedTabTitle, useVerificationLock } from '@/verification';

export default function ChatScreen() {
  // 학생 인증 전에는 서버가 데이터를 주지 않아서, 화면을 띄우지 않고 안내만 보여줘요
  const locked = useVerificationLock();
  return locked ? (
    <LockedTab tab="chat" header={<LockedTabTitle title="채팅" />} />
  ) : (
    <ChatContent />
  );
}

function ChatContent() {
  const insets = useSafeAreaInsets();
  const { rooms, status, refreshing, refresh, retry, clearUnread, leave, removeRoom } =
    useChatRooms();
  const openRoom = (room: OpenedRoom) => {
    clearUnread(room.id);
    router.push({
      pathname: '/chat/[id]',
      params: {
        id: room.id,
        name: room.name,
        field: room.field,
        ...(room.userId !== undefined && { userId: String(room.userId) }),
      },
    });
  };

  return (
    <ChatListScreen
      rooms={rooms}
      status={status}
      refreshing={refreshing}
      onRefresh={refresh}
      onRetry={retry}
      topInset={insets.top}
      onOpen={openRoom}
      onLeave={leave}
      onLeft={removeRoom}
    />
  );
}
