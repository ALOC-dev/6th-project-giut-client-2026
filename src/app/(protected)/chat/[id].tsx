import * as Clipboard from 'expo-clipboard';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatRoomScreen, DEFAULT_CHAT_FIELD, isChatField, useChatRoom } from '@/screens/chat';
import { parseUserId } from '@/screens/user-profile';
import { color, space } from '@/theme';

type ChatRoomParams = {
  id?: string | string[];
  name?: string | string[];
  field?: string | string[];
  userId?: string | string[];
};

const firstParam = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default function ChatRoomRoute() {
  const params = useLocalSearchParams<ChatRoomParams>();
  const id = firstParam(params.id) ?? '';

  return <ChatRoomContent key={id} id={id} params={params} />;
}

function ChatRoomContent({ id, params }: { id: string; params: ChatRoomParams }) {
  const insets = useSafeAreaInsets();
  const name = firstParam(params.name);
  const fieldParam = firstParam(params.field);
  const room = useChatRoom(
    Number(id),
    name ? { name, field: isChatField(fieldParam) ? fieldParam : DEFAULT_CHAT_FIELD } : undefined,
    parseUserId(params.userId),
  );
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/chat');
  };
  const handleLeave = async () => {
    await room.leave();
    router.dismissTo('/chat');
  };

  return (
    <>
      <Stack.Screen
        options={{
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: color.surface },
          gestureEnabled: true,
        }}
      />
      <ChatRoomScreen
        partner={room.partner?.name ?? ''}
        partnerField={room.partner?.field ?? DEFAULT_CHAT_FIELD}
        partnerImageUrl={room.partner?.imageUrl}
        partnerGone={room.partnerGone}
        messages={room.messages}
        status={room.status}
        hasOlder={room.hasOlder}
        loadingOlder={room.loadingOlder}
        onLoadOlder={room.loadOlder}
        onReload={room.reload}
        onSend={room.send}
        onRetrySend={room.retrySend}
        onDiscard={room.discard}
        onDelete={room.deleteMessage}
        topInset={insets.top}
        bottomInset={Math.max(insets.bottom, space[3])}
        onBack={handleBack}
        onLeave={handleLeave}
        onCopy={(text) => Clipboard.setStringAsync(text)}
      />
    </>
  );
}
