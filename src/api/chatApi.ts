import { apiClient } from './client';

export type ChatRoomType = 'PERSONAL' | 'TEAM';
export type ChatRoomStatus = 'ACTIVE' | 'CLOSED' | 'DELETED';
export type ChatMessageType = 'TEXT' | 'IMAGE' | 'SYSTEM';
export type ChatMessageStatus = 'ACTIVE' | 'DELETED';

export type ChatRoomResponse = {
  chatRoomId: number;
  type: ChatRoomType;
  status: ChatRoomStatus;
  targetUserId: number | null;
  created: boolean;
  createdAt: string;
};

export type ChatMessageResponse = {
  messageId: number;
  chatRoomId: number;
  senderId: number | null;
  clientMessageId: string | null;
  content: string;
  messageType: ChatMessageType;
  status: ChatMessageStatus;
  createdAt: string;
};

export type ChatMessagePage = {
  chatRoomId: number;
  nextCursor: number | null;
  size: number;
  hasNext: boolean;
  messages: ChatMessageResponse[];
};

export type ChatMessageQuery = {
  beforeMessageId?: number;
  afterMessageId?: number;
  size?: number;
};

export const CHAT_MESSAGE_PAGE_SIZE = 30;

export type ChatMessageSyncPage = {
  chatRoomId: number;
  messages: ChatMessageResponse[];
  hasNext: boolean;
  syncCursor: number | null;
};

export async function fetchChatRooms() {
  const { data } = await apiClient.get<{ chatRooms: ChatRoomResponse[] | null }>('/api/chat-rooms');
  return data.chatRooms ?? [];
}

export async function fetchChatRoom(chatRoomId: number) {
  const { data } = await apiClient.get<ChatRoomResponse>(`/api/chat-rooms/${chatRoomId}`);
  return data;
}

export async function createPersonalChatRoom(targetUserId: number) {
  const { data } = await apiClient.post<ChatRoomResponse>('/api/chat-rooms/personal', {
    targetUserId,
  });
  return data;
}

export async function fetchChatMessages(chatRoomId: number, query: ChatMessageQuery = {}) {
  const { data } = await apiClient.get<ChatMessagePage>(`/api/chat-rooms/${chatRoomId}/messages`, {
    params: {
      beforeMessageId: query.beforeMessageId,
      afterMessageId: query.afterMessageId,
      size: query.size ?? CHAT_MESSAGE_PAGE_SIZE,
    },
  });
  return { ...data, messages: data.messages ?? [] };
}

export async function syncChatMessages(
  chatRoomId: number,
  afterMessageId: number,
  size = CHAT_MESSAGE_PAGE_SIZE,
) {
  const { data } = await apiClient.get<ChatMessageSyncPage>(
    `/api/chat-rooms/${chatRoomId}/messages/sync`,
    { params: { afterMessageId, size } },
  );
  return { ...data, messages: data.messages ?? [] };
}

export async function sendChatMessage(
  chatRoomId: number,
  message: { clientMessageId: string; content: string },
) {
  const { data } = await apiClient.post<ChatMessageResponse>(
    `/api/chat-rooms/${chatRoomId}/messages`,
    message,
  );
  return data;
}

export async function markChatRoomRead(chatRoomId: number, messageId: number) {
  await apiClient.patch(`/api/chat-rooms/${chatRoomId}/read`, null, { params: { messageId } });
}

export async function fetchChatUnreadCount(chatRoomId: number) {
  const { data } = await apiClient.get<{ chatRoomId: number; unreadCount: number }>(
    `/api/chat-rooms/${chatRoomId}/unread-count`,
  );
  return data.unreadCount;
}

export async function deleteChatMessage(chatRoomId: number, messageId: number) {
  await apiClient.delete(`/api/chat-rooms/${chatRoomId}/messages/${messageId}`);
}

export async function leaveChatRoom(chatRoomId: number) {
  await apiClient.delete(`/api/chat-rooms/${chatRoomId}`);
}
