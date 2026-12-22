import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatListScreen, useChatRooms, type OpenedRoom } from '@/screens/chat';

export default function ChatScreen() {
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
        offer: room.offer ? 'true' : 'false',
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
      onBrowse={() => router.navigate('/contest')}
    />
  );
}
