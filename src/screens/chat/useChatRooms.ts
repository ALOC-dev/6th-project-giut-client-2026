import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { fetchChatRooms, leaveChatRoom } from '@/api/chatApi';

import type { ChatRoom } from './chatModel';
import { toChatRoom } from './chatRoomList';

const LIST_POLL_INTERVAL_MS = 30_000;

export type ChatLoadStatus = 'loading' | 'ready' | 'error';

export function useChatRooms() {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [status, setStatus] = useState<ChatLoadStatus>('loading');
  const [refreshing, setRefreshing] = useState(false);
  const requestRef = useRef(0);
  const loadedRef = useRef(false);
  const roomsRef = useRef<ChatRoom[]>([]);

  useEffect(() => {
    roomsRef.current = rooms;
  }, [rooms]);

  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent') => {
    const request = ++requestRef.current;
    if (mode === 'initial') setStatus('loading');
    if (mode === 'refresh') setRefreshing(true);

    try {
      const dtos = await fetchChatRooms();
      const previous = new Map(roomsRef.current.map((room) => [room.id, room]));
      const converted = await Promise.all(
        dtos
          .filter((room) => room.status !== 'DELETED')
          .map((room) => toChatRoom(room, previous.get(String(room.chatRoomId)))),
      );
      const next = converted.filter((room): room is ChatRoom => room !== null);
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
