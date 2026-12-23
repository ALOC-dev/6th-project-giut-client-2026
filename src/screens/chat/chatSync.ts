import { isAxiosError } from 'axios';

import { fetchChatMessages, syncChatMessages, type ChatMessageResponse } from '@/api/chatApi';

export type ChatSyncMode = { legacy: boolean };

export type ChatSyncPageResult = {
  messages: ChatMessageResponse[];
  hasNext: boolean;
  cursor: number;
};

const maxMessageId = (messages: ChatMessageResponse[], fallback: number) =>
  messages.reduce((latest, message) => Math.max(latest, message.messageId), fallback);

async function fetchLegacyPage(chatRoomId: number, cursor: number): Promise<ChatSyncPageResult> {
  const page = await fetchChatMessages(chatRoomId, { afterMessageId: cursor });
  return {
    messages: page.messages,
    hasNext: page.hasNext && page.messages.length > 0,
    cursor: maxMessageId(page.messages, cursor),
  };
}

export async function fetchChatSyncPage(
  chatRoomId: number,
  cursor: number,
  mode: ChatSyncMode,
): Promise<ChatSyncPageResult> {
  if (mode.legacy) return fetchLegacyPage(chatRoomId, cursor);

  try {
    const page = await syncChatMessages(chatRoomId, cursor);
    return {
      messages: page.messages,
      hasNext: page.hasNext && page.messages.length > 0,
      cursor: Math.max(cursor, page.syncCursor ?? maxMessageId(page.messages, cursor)),
    };
  } catch (error) {
    if (!isAxiosError(error) || error.response?.status !== 404) throw error;
    mode.legacy = true;
    return fetchLegacyPage(chatRoomId, cursor);
  }
}
