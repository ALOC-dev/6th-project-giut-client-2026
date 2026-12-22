import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  deleteChatMessage,
  fetchChatMessages,
  fetchChatRoom,
  leaveChatRoom,
  markChatRoomRead,
  sendChatMessage,
  type ChatMessagePage,
} from '@/api/chatApi';
import { subscribeToChatRoom } from '@/api/chatSocket';
import { fetchMyProfile } from '@/api/profileApi';

import {
  DEFAULT_CHAT_FIELD,
  mergeChatMessages,
  toChatMessage,
  type ChatMessage,
} from './chatModel';
import { getChatPartner, UNKNOWN_PARTNER_NAME, type ChatPartner } from './chatPartner';
import { fetchChatSyncPage, type ChatSyncMode } from './chatSync';
import type { ChatLoadStatus } from './useChatRooms';

const POLL_INTERVAL_MS = 5000;
const CONNECTED_POLL_INTERVAL_MS = 30_000;
const MAX_SYNC_PAGES_PER_RUN = 10;

const latestMessageId = (messages: ChatMessage[]) =>
  messages.reduce<number | undefined>(
    (latest, message) =>
      message.messageId !== undefined && (latest === undefined || message.messageId > latest)
        ? message.messageId
        : latest,
    undefined,
  );

export function useChatRoom(chatRoomId: number, initialPartner?: ChatPartner) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<ChatLoadStatus>('loading');
  const [partner, setPartner] = useState<ChatPartner | undefined>(initialPartner);
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [loadKey, setLoadKey] = useState(0);
  const [socketConnected, setSocketConnected] = useState(false);
  const [appActive, setAppActive] = useState(AppState.currentState !== 'background');
  const messagesRef = useRef<ChatMessage[]>([]);
  const myUserIdRef = useRef<number | null>(null);
  const olderCursorRef = useRef<number | null>(null);
  const loadingOlderRef = useRef(false);
  const syncCursorRef = useRef(0);
  const syncModeRef = useRef<ChatSyncMode>({ legacy: false });
  const syncingRef = useRef(false);
  const syncAgainRef = useRef(false);
  const lastReadRef = useRef<number | undefined>(undefined);
  const mountedRef = useRef(true);
  const initialPartnerRef = useRef(initialPartner);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const update = useCallback((updater: (current: ChatMessage[]) => ChatMessage[]) => {
    messagesRef.current = updater(messagesRef.current);
    setMessages(messagesRef.current);
  }, []);

  const applyPage = useCallback(
    (page: ChatMessagePage) => {
      const incoming = page.messages.map((dto) => toChatMessage(dto, myUserIdRef.current));
      update((current) => mergeChatMessages(current, incoming));
    },
    [update],
  );

  const markRead = useCallback(() => {
    const latest = latestMessageId(messagesRef.current);
    if (latest === undefined || (lastReadRef.current ?? -1) >= latest) return;
    lastReadRef.current = latest;
    markChatRoomRead(chatRoomId, latest).catch(() => {
      if (lastReadRef.current === latest) lastReadRef.current = undefined;
    });
  }, [chatRoomId]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const [me, page] = await Promise.all([fetchMyProfile(), fetchChatMessages(chatRoomId)]);
        if (cancelled) return;
        myUserIdRef.current = me.profile?.userId ?? null;
        messagesRef.current = [];
        applyPage(page);
        syncCursorRef.current = page.messages.reduce(
          (latest, message) => Math.max(latest, message.messageId),
          0,
        );
        olderCursorRef.current = page.nextCursor;
        setHasOlder(page.hasNext && page.nextCursor !== null);
        setStatus('ready');
        markRead();
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [applyPage, chatRoomId, loadKey, markRead]);

  useEffect(() => {
    if (initialPartnerRef.current) return;
    let cancelled = false;

    fetchChatRoom(chatRoomId)
      .then((room) => (room.targetUserId != null ? getChatPartner(room.targetUserId) : null))
      .then((found) => {
        if (!cancelled)
          setPartner(found ?? { name: UNKNOWN_PARTNER_NAME, field: DEFAULT_CHAT_FIELD });
      })
      .catch(() => {
        if (!cancelled) setPartner({ name: UNKNOWN_PARTNER_NAME, field: DEFAULT_CHAT_FIELD });
      });

    return () => {
      cancelled = true;
    };
  }, [chatRoomId]);

  const catchUp = useCallback(async () => {
    if (status !== 'ready') return;
    if (syncingRef.current) {
      syncAgainRef.current = true;
      return;
    }
    syncingRef.current = true;
    try {
      do {
        syncAgainRef.current = false;
        for (let page = 0; page < MAX_SYNC_PAGES_PER_RUN; page += 1) {
          const result = await fetchChatSyncPage(
            chatRoomId,
            syncCursorRef.current,
            syncModeRef.current,
          );
          if (!mountedRef.current) return;
          update((current) =>
            mergeChatMessages(
              current,
              result.messages.map((dto) => toChatMessage(dto, myUserIdRef.current)),
            ),
          );
          syncCursorRef.current = result.cursor;
          if (!result.hasNext) break;
        }
      } while (syncAgainRef.current && mountedRef.current);
      markRead();
    } catch {
      return;
    } finally {
      syncingRef.current = false;
    }
  }, [chatRoomId, markRead, status, update]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) =>
      setAppActive(next !== 'background'),
    );
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (status !== 'ready' || !appActive) return;

    return subscribeToChatRoom({
      chatRoomId,
      onMessage: (dto) => {
        if (!mountedRef.current) return;
        update((current) => mergeChatMessages(current, [toChatMessage(dto, myUserIdRef.current)]));
        markRead();
      },
      onStatusChange: (next) => {
        const connected = next === 'connected';
        setSocketConnected(connected);
        if (connected) void catchUp();
      },
    });
  }, [appActive, catchUp, chatRoomId, markRead, status, update]);

  useEffect(() => {
    if (status !== 'ready' || !appActive) return;
    const timer = setInterval(
      () => void catchUp(),
      socketConnected ? CONNECTED_POLL_INTERVAL_MS : POLL_INTERVAL_MS,
    );
    return () => clearInterval(timer);
  }, [appActive, catchUp, socketConnected, status]);

  const loadOlder = useCallback(async () => {
    const cursor = olderCursorRef.current;
    if (loadingOlderRef.current || cursor === null || status !== 'ready') return;
    loadingOlderRef.current = true;
    setLoadingOlder(true);
    try {
      const page = await fetchChatMessages(chatRoomId, { beforeMessageId: cursor });
      if (!mountedRef.current) return;
      applyPage(page);
      olderCursorRef.current = page.nextCursor;
      setHasOlder(page.hasNext && page.nextCursor !== null);
    } catch {
      return;
    } finally {
      loadingOlderRef.current = false;
      if (mountedRef.current) setLoadingOlder(false);
    }
  }, [applyPage, chatRoomId, status]);

  const deliver = useCallback(
    async (clientMessageId: string, content: string) => {
      try {
        const sent = await sendChatMessage(chatRoomId, { clientMessageId, content });
        if (!mountedRef.current) return;
        update((current) => mergeChatMessages(current, [toChatMessage(sent, myUserIdRef.current)]));
        markRead();
      } catch {
        if (!mountedRef.current) return;
        update((current) =>
          current.map((message) =>
            message.clientMessageId === clientMessageId && message.messageId === undefined
              ? { ...message, sendState: 'failed' }
              : message,
          ),
        );
      }
    },
    [chatRoomId, markRead, update],
  );

  const send = useCallback(
    (content: string) => {
      const clientMessageId = Crypto.randomUUID();
      update((current) => [
        ...current,
        {
          id: clientMessageId,
          clientMessageId,
          who: 'me',
          kind: 'text',
          at: Date.now(),
          text: content,
          sendState: 'sending',
        },
      ]);
      void deliver(clientMessageId, content);
    },
    [deliver, update],
  );

  const retrySend = useCallback(
    (id: string) => {
      const target = messagesRef.current.find((message) => message.id === id);
      if (!target?.clientMessageId || target.sendState !== 'failed') return;
      const clientMessageId = target.clientMessageId;
      update((current) =>
        current.map((message) =>
          message.id === id ? { ...message, sendState: 'sending', at: Date.now() } : message,
        ),
      );
      void deliver(clientMessageId, target.text ?? '');
    },
    [deliver, update],
  );

  const discard = useCallback(
    (id: string) => {
      update((current) =>
        current.filter((message) => message.id !== id || message.sendState !== 'failed'),
      );
    },
    [update],
  );

  const deleteMessage = useCallback(
    async (id: string) => {
      const target = messagesRef.current.find((message) => message.id === id);
      if (target?.messageId === undefined) throw new Error('삭제할 수 없는 메시지예요.');
      const setDeleted = (deleted: boolean) =>
        update((current) =>
          current.map((message) => (message.id === id ? { ...message, deleted } : message)),
        );

      setDeleted(true);
      try {
        await deleteChatMessage(chatRoomId, target.messageId);
      } catch (error) {
        if (mountedRef.current) setDeleted(false);
        throw error;
      }
    },
    [chatRoomId, update],
  );

  const leave = useCallback(() => leaveChatRoom(chatRoomId), [chatRoomId]);
  const reload = useCallback(() => {
    setStatus('loading');
    setLoadKey((key) => key + 1);
  }, []);

  return {
    messages,
    status,
    partner,
    hasOlder,
    loadingOlder,
    loadOlder,
    send,
    retrySend,
    discard,
    deleteMessage,
    leave,
    reload,
  };
}
