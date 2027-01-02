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

type SubscribeToChatRoomsOptions = {
  chatRoomIds: number[];
  // 서버가 구독을 거절하면(차단한 상대의 방 등) 다시 연결하지 않아요. 같은 방에서 또 거절당해서요
  stopOnReject?: boolean;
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

type SubscribeToChatRoomOptions = Pick<
  SubscribeToChatRoomsOptions,
  'onMessage' | 'onStatusChange'
> & { chatRoomId: number };

export function subscribeToChatRoom({ chatRoomId, ...options }: SubscribeToChatRoomOptions) {
  return subscribeToChatRooms({ chatRoomIds: [chatRoomId], ...options });
}

/** 연결 하나로 여러 채팅방의 새 메시지를 받아요. */
export function subscribeToChatRooms({
  chatRoomIds,
  stopOnReject = false,
  onMessage,
  onStatusChange,
}: SubscribeToChatRoomsOptions) {
  let subscriptions: StompSubscription[] = [];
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
      subscriptions = chatRoomIds.map((chatRoomId) =>
        client.subscribe(`/user/queue/chat-rooms/${chatRoomId}`, (frame: IMessage) => {
          const message = parseChatSocketMessage(frame.body);
          if (!stopped && message && message.chatRoomId === chatRoomId) onMessage(message);
        }),
      );
      notify('connected');
    },
    onDisconnect: () => notify('disconnected'),
    onWebSocketClose: () => notify('disconnected'),
    onStompError: () => {
      notify('error');
      if (stopOnReject) void client.deactivate();
    },
    onWebSocketError: () => notify('error'),
  });

  client.activate();

  return () => {
    stopped = true;
    if (client.connected) subscriptions.forEach((subscription) => subscription.unsubscribe());
    void client.deactivate();
  };
}
