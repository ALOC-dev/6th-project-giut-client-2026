import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import {
  fetchChatMessages,
  fetchChatRooms,
  fetchChatUnreadCount,
  leaveChatRoom,
  type ChatRoomResponse,
} from '@/api/chatApi';

import { DEFAULT_CHAT_FIELD, parseChatTime, toMessagePreview, type ChatRoom } from './chatModel';
import { getChatPartner, TEAM_CHAT_NAME, UNKNOWN_PARTNER_NAME } from './chatPartner';

const LIST_POLL_INTERVAL_MS = 30_000;

export type ChatLoadStatus = 'loading' | 'ready' | 'error';

async function toChatRoom(dto: ChatRoomResponse): Promise<ChatRoom> {
  const [partner, latest, unread] = await Promise.all([
    dto.targetUserId != null ? getChatPartner(dto.targetUserId).catch(() => null) : null,
    fetchChatMessages(dto.chatRoomId, { size: 1 })
      .then((page) => page.messages[page.messages.length - 1])
      .catch(() => undefined),
    fetchChatUnreadCount(dto.chatRoomId).catch(() => 0),
  ]);

  return {
    id: String(dto.chatRoomId),
    name: partner?.name ?? (dto.type === 'TEAM' ? TEAM_CHAT_NAME : UNKNOWN_PARTNER_NAME),
    field: partner?.field ?? DEFAULT_CHAT_FIELD,
    last: toMessagePreview(latest),
    at: parseChatTime(latest?.createdAt ?? dto.createdAt),
    unread,
  };
}

export function useChatRooms() {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [status, setStatus] = useState<ChatLoadStatus>('loading');
  const [refreshing, setRefreshing] = useState(false);
  const requestRef = useRef(0);
  const loadedRef = useRef(false);

  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent') => {
    const request = ++requestRef.current;
    if (mode === 'initial') setStatus('loading');
    if (mode === 'refresh') setRefreshing(true);

    try {
      const dtos = await fetchChatRooms();
      const next = await Promise.all(
        dtos.filter((room) => room.status !== 'DELETED').map(toChatRoom),
      );
      if (request !== requestRef.current) return true;
      loadedRef.current = true;
      setRooms(next);
      setStatus('ready');
      return true;
    } catch {
      if (request !== requestRef.current) return true;
      if (!loadedRef.current) setStatus('error');
      return false;
    } finally {
      if (request === requestRef.current) setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load(loadedRef.current ? 'silent' : 'initial');
      const timer = setInterval(() => void load('silent'), LIST_POLL_INTERVAL_MS);
      return () => clearInterval(timer);
    }, [load]),
  );

  const refresh = useCallback(() => load('refresh'), [load]);
  const retry = useCallback(() => load('initial'), [load]);

  const clearUnread = useCallback((id: string) => {
    setRooms((current) => current.map((room) => (room.id === id ? { ...room, unread: 0 } : room)));
  }, []);

  const leave = useCallback(async (id: string) => {
    await leaveChatRoom(Number(id));
    requestRef.current += 1;
    setRefreshing(false);
  }, []);

  const removeRoom = useCallback((id: string) => {
    setRooms((current) => current.filter((room) => room.id !== id));
  }, []);

  return { rooms, status, refreshing, refresh, retry, clearUnread, leave, removeRoom };
}
