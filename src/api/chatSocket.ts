import { Client, type IMessage, type StompSubscription } from '@stomp/stompjs';

import { getAccessToken } from '@/auth/tokenStorage';

import type { ChatMessageResponse } from './chatApi';
import { API_BASE_URL } from './config';

export const CHAT_WEBSOCKET_URL =
  process.env.EXPO_PUBLIC_CHAT_WS_URL ?? `${API_BASE_URL.replace(/^http/, 'ws')}/ws/chat`;

type NativeWebSocketConstructor = new (
  url: string,
  protocols: string[],
  options: { headers: Record<string, string> },
) => WebSocket;

const NativeWebSocket = WebSocket as unknown as NativeWebSocketConstructor;

export type ChatSocketStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

type SubscribeToChatRoomOptions = {
  chatRoomId: number;
  onMessage: (message: ChatMessageResponse) => void;
  onStatusChange?: (status: ChatSocketStatus) => void;
};

export function parseChatSocketMessage(body: string): ChatMessageResponse | null {
  try {
    const message = JSON.parse(body) as Partial<ChatMessageResponse>;
    if (
      typeof message.messageId !== 'number' ||
      typeof message.chatRoomId !== 'number' ||
      typeof message.content !== 'string' ||
      typeof message.createdAt !== 'string'
    ) {
      return null;
    }
    return message as ChatMessageResponse;
  } catch {
    return null;
  }
}

export function subscribeToChatRoom({
  chatRoomId,
  onMessage,
  onStatusChange,
}: SubscribeToChatRoomOptions) {
  let subscription: StompSubscription | undefined;
  let stopped = false;
  const notify = (status: ChatSocketStatus) => {
    if (!stopped) onStatusChange?.(status);
  };

  let authHeaders: Record<string, string> = {};

  const client = new Client({
    webSocketFactory: () =>
      new NativeWebSocket(CHAT_WEBSOCKET_URL, client.stompVersions.protocolVersions(), {
        headers: authHeaders,
      }),
    reconnectDelay: 5_000,
    heartbeatIncoming: 10_000,
    heartbeatOutgoing: 10_000,
    forceBinaryWSFrames: true,
    appendMissingNULLonIncoming: true,
    discardWebsocketOnCommFailure: true,
    beforeConnect: async () => {
      const accessToken = await getAccessToken();
      authHeaders = accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
      client.connectHeaders = authHeaders;
      notify('connecting');
    },
    onConnect: () => {
      if (stopped) return;
      subscription = client.subscribe(`/user/queue/chat-rooms/${chatRoomId}`, (frame: IMessage) => {
        const message = parseChatSocketMessage(frame.body);
        if (message && message.chatRoomId === chatRoomId) onMessage(message);
      });
      notify('connected');
    },
    onDisconnect: () => notify('disconnected'),
    onWebSocketClose: () => notify('disconnected'),
    onStompError: () => notify('error'),
    onWebSocketError: () => notify('error'),
  });

  client.activate();

  return () => {
    stopped = true;
    if (client.connected) subscription?.unsubscribe();
    void client.deactivate();
  };
}
