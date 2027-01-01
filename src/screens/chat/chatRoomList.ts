import {
  fetchChatMessages,
  fetchChatUnreadCount,
  type ChatMessageResponse,
  type ChatRoomResponse,
} from '@/api/chatApi';

import { DEFAULT_CHAT_FIELD, parseChatTime, toMessagePreview, type ChatRoom } from './chatModel';
import { getChatPartner, TEAM_CHAT_NAME, UNKNOWN_PARTNER_NAME } from './chatPartner';

type LatestMessage = { message: ChatMessageResponse | undefined };

// 목록에 보여줄 방으로 바꿔요. 대화가 하나도 없는 1:1 방은 null이에요
// (프로필에서 '메시지 보내기'를 누르면 방이 먼저 생겨서, 아무것도 보내지 않은 방이 남지 않게 빼요)
// 메시지를 불러오지 못한 방과 팀 채팅방은 그대로 보여줘요
export async function toChatRoom(
  dto: ChatRoomResponse,
  previous?: ChatRoom,
): Promise<ChatRoom | null> {
  const [partner, latest, unread] = await Promise.all([
    dto.targetUserId != null ? getChatPartner(dto.targetUserId).catch(() => null) : null,
    fetchChatMessages(dto.chatRoomId, { size: 1 })
      .then((page): LatestMessage => ({ message: page.messages[page.messages.length - 1] }))
      .catch(() => null),
    fetchChatUnreadCount(dto.chatRoomId).catch(() => previous?.unread ?? 0),
  ]);

  if (dto.type === 'PERSONAL' && latest && !latest.message) return null;

  const fallbackName = dto.type === 'TEAM' ? TEAM_CHAT_NAME : UNKNOWN_PARTNER_NAME;

  return {
    id: String(dto.chatRoomId),
    name: partner?.name ?? previous?.name ?? fallbackName,
    field: partner?.field ?? previous?.field ?? DEFAULT_CHAT_FIELD,
    // 이번에 프로필을 못 받았으면 전에 보이던 사진을 그대로 둬요
    imageUrl: partner ? partner.imageUrl : previous?.imageUrl,
    userId: dto.targetUserId ?? undefined,
    last: latest ? toMessagePreview(latest.message) : (previous?.last ?? ''),
    at: latest
      ? parseChatTime(latest.message?.createdAt ?? dto.createdAt)
      : (previous?.at ?? parseChatTime(dto.createdAt)),
    unread,
  };
}
