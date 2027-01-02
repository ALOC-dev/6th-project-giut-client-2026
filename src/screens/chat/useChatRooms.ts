import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { fetchChatRooms, leaveChatRoom } from '@/api/chatApi';
import { subscribeToChatRooms } from '@/api/chatSocket';
import { refreshChatUnreadRooms } from '@/api/chatUnreadQueries';

import type { ChatRoom } from './chatModel';
import { toChatRoom } from './chatRoomList';

// 실시간 연결이 됐을 때 목록 전체를 다시 맞추는 간격
const CONNECTED_POLL_INTERVAL_MS = 30_000;
// 실시간 연결이 안 될 때 목록 전체를 새로 받는 간격
const POLL_INTERVAL_MS = 10_000;
// 새로 생긴 방은 아직 구독하지 않아서, 방 목록만 가볍게 확인해요
const NEW_ROOM_CHECK_INTERVAL_MS = 10_000;

export type ChatLoadStatus = 'loading' | 'ready' | 'error';

export function useChatRooms() {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [status, setStatus] = useState<ChatLoadStatus>('loading');
  const [refreshing, setRefreshing] = useState(false);
  const requestRef = useRef(0);
  const loadedRef = useRef(false);
  const roomsRef = useRef<ChatRoom[]>([]);
  const loadingCountRef = useRef(0);
  // 새 메시지가 왔지만 아직 목록에 반영하지 않은 방
  const changedIdsRef = useRef(new Set<string>());
  // 지금 받고 있는 방. 더 새 요청에 밀려 결과가 버려지면 그 요청이 이어서 받아요
  const loadingIdsRef = useRef(new Set<string>());
  // 구독할 방 번호를 쉼표로 이은 값. 방이 그대로면 연결을 다시 만들지 않게 글자로 둬요
  const [activeRoomIds, setActiveRoomIds] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);
  const [focused, setFocused] = useState(false);
  const [appActive, setAppActive] = useState(AppState.currentState !== 'background');
  const watching = focused && appActive;

  useEffect(() => {
    roomsRef.current = rooms;
  }, [rooms]);

  // changed: 새 메시지가 온 방과 처음 보는 방만 새로 받고, 나머지는 보이던 값을 그대로 써요
  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent' | 'changed') => {
    const request = ++requestRef.current;
    const changedIds = new Set([...loadingIdsRef.current, ...changedIdsRef.current]);
    loadingIdsRef.current = changedIds;
    changedIdsRef.current.clear();
    loadingCountRef.current += 1;
    if (mode === 'initial') setStatus('loading');
    if (mode === 'refresh') setRefreshing(true);

    try {
      const dtos = await fetchChatRooms();
      const previous = new Map(roomsRef.current.map((room) => [room.id, room]));
      const converted = await Promise.all(
        dtos
          .filter((room) => room.status !== 'DELETED')
          .map((room) => {
            const id = String(room.chatRoomId);
            const shown = previous.get(id);
            if (mode === 'changed' && shown && !changedIds.has(id)) return shown;
            return toChatRoom(room, shown);
          }),
      );
      const next = converted.filter((room): room is ChatRoom => room !== null);
      if (request !== requestRef.current) return true;
      loadedRef.current = true;
      loadingIdsRef.current = new Set();
      // 바로 이어서 받을 때 방금 받은 값을 쓰게, 화면을 그리기 전에 기억해요
      roomsRef.current = next;
      setRooms(next);
      setActiveRoomIds(
        dtos
          .filter((room) => room.status === 'ACTIVE')
          .map((room) => room.chatRoomId)
          .sort((a, b) => a - b)
          .join(','),
      );
      setStatus('ready');
      return true;
    } catch {
      if (request !== requestRef.current) return true;
      // 반영하지 못한 방은 다음에 다시 받아요
      changedIds.forEach((id) => changedIdsRef.current.add(id));
      loadingIdsRef.current = new Set();
      if (!loadedRef.current) setStatus('error');
      return false;
    } finally {
      loadingCountRef.current -= 1;
      if (request === requestRef.current) setRefreshing(false);
    }
  }, []);

  // 받는 중이면 끝난 뒤에 이어서 받아요. 겹쳐 부르면 먼저 받던 결과가 버려져요
  const loadChanged = useCallback(async () => {
    if (loadingCountRef.current > 0) return;
    let ok: boolean;
    do {
      ok = await load('changed');
    } while (ok && changedIdsRef.current.size > 0 && loadingCountRef.current === 0);
  }, [load]);

  const loadAll = useCallback(async () => {
    await load(loadedRef.current ? 'silent' : 'initial');
    if (changedIdsRef.current.size > 0) await loadChanged();
  }, [load, loadChanged]);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) =>
      setAppActive(next !== 'background'),
    );
    return () => subscription.remove();
  }, []);

  // 목록을 열 때와 앱으로 돌아왔을 때 바로 새로 받아요
  useEffect(() => {
    if (watching) void loadAll();
  }, [loadAll, watching]);

  useEffect(() => {
    if (!watching || !activeRoomIds) return;
    const unsubscribe = subscribeToChatRooms({
      chatRoomIds: activeRoomIds.split(',').map(Number),
      stopOnReject: true,
      onMessage: (message) => {
        changedIdsRef.current.add(String(message.chatRoomId));
        void loadChanged();
      },
      onStatusChange: (next) => {
        setSocketConnected(next === 'connected');
        // 연결되기 전에 온 메시지를 놓치지 않게 한 번 더 받아요
        if (next === 'connected') void loadAll();
      },
    });
    return () => {
      unsubscribe();
      setSocketConnected(false);
    };
  }, [activeRoomIds, loadAll, loadChanged, watching]);

  useEffect(() => {
    if (!watching) return;
    const timer = setInterval(
      () => void loadAll(),
      socketConnected ? CONNECTED_POLL_INTERVAL_MS : POLL_INTERVAL_MS,
    );
    return () => clearInterval(timer);
  }, [loadAll, socketConnected, watching]);

  useEffect(() => {
    if (!watching || !socketConnected) return;
    const timer = setInterval(() => void loadChanged(), NEW_ROOM_CHECK_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [loadChanged, socketConnected, watching]);

  const refresh = useCallback(async () => {
    const ok = await load('refresh');
    if (changedIdsRef.current.size > 0) void loadChanged();
    return ok;
  }, [load, loadChanged]);
  const retry = useCallback(() => load('initial'), [load]);

  const clearUnread = useCallback((id: string) => {
    setRooms((current) => current.map((room) => (room.id === id ? { ...room, unread: 0 } : room)));
  }, []);

  const leave = useCallback(async (id: string) => {
    await leaveChatRoom(Number(id));
    refreshChatUnreadRooms();
    requestRef.current += 1;
    setRefreshing(false);
  }, []);

  const removeRoom = useCallback((id: string) => {
    setRooms((current) => current.filter((room) => room.id !== id));
  }, []);

  return { rooms, status, refreshing, refresh, retry, clearUnread, leave, removeRoom };
}
