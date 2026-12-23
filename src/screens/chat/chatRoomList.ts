import {
  fetchChatMessages,
  fetchChatUnreadCount,
  type ChatMessageResponse,
  type ChatRoomResponse,
} from '@/api/chatApi';

import { DEFAULT_CHAT_FIELD, parseChatTime, toMessagePreview, type ChatRoom } from './chatModel';
import { getChatPartner, TEAM_CHAT_NAME, UNKNOWN_PARTNER_NAME } from './chatPartner';

type LatestMessage = { message: ChatMessageResponse | undefined };

export async function toChatRoom(dto: ChatRoomResponse, previous?: ChatRoom): Promise<ChatRoom> {
  const [partner, latest, unread] = await Promise.all([
    dto.targetUserId != null ? getChatPartner(dto.targetUserId).catch(() => null) : null,
    fetchChatMessages(dto.chatRoomId, { size: 1 })
      .then((page): LatestMessage => ({ message: page.messages[page.messages.length - 1] }))
      .catch(() => null),
    fetchChatUnreadCount(dto.chatRoomId).catch(() => previous?.unread ?? 0),
  ]);

  const fallbackName = dto.type === 'TEAM' ? TEAM_CHAT_NAME : UNKNOWN_PARTNER_NAME;

  return {
    id: String(dto.chatRoomId),
    name: partner?.name ?? previous?.name ?? fallbackName,
    field: partner?.field ?? previous?.field ?? DEFAULT_CHAT_FIELD,
    last: latest ? toMessagePreview(latest.message) : (previous?.last ?? ''),
    at: latest
      ? parseChatTime(latest.message?.createdAt ?? dto.createdAt)
      : (previous?.at ?? parseChatTime(dto.createdAt)),
    unread,
  };
}
