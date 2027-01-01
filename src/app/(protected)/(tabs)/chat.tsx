import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatListScreen, useChatRooms, type OpenedRoom } from '@/screens/chat';
import { LockedTabTitle, VerifiedTab } from '@/verification';

export default function ChatScreen() {
  return (
    <VerifiedTab tab="chat" header={<LockedTabTitle title="채팅" />}>
      <ChatContent />
    </VerifiedTab>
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
