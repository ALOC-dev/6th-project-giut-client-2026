import { useQueries, useQuery } from '@tanstack/react-query';

import { fetchChatRooms, fetchChatUnreadCount } from './chatApi';
import { getApiErrorStatus } from './errors';
import { queryClient } from './queryClient';

// 새로 생긴 방을 찾는 간격
const ROOMS_INTERVAL_MS = 30_000;
// 실시간 연결이 안 될 때 안 읽은 수를 새로 받는 간격
const COUNT_INTERVAL_MS = 30_000;

export const chatUnreadKeys = {
  all: ['chatUnread'] as const,
  rooms: () => [...chatUnreadKeys.all, 'rooms'] as const,
  counts: () => [...chatUnreadKeys.all, 'count'] as const,
  count: (chatRoomId: number) => [...chatUnreadKeys.counts(), chatRoomId] as const,
};

// 안 읽은 수를 셀 방. 닫히거나 지워진 방은 서버가 수를 주지 않아서 빼요
async function fetchActiveRoomIds() {
  const rooms = await fetchChatRooms();
  return rooms
    .filter((room) => room.status === 'ACTIVE')
    .map((room) => room.chatRoomId)
    .sort((a, b) => a - b);
}

// 차단하거나 나가서 볼 수 없는 방은 서버가 거절해요. 전에 받은 수가 남지 않게 0으로 봐요
async function fetchCount(chatRoomId: number) {
  try {
    return await fetchChatUnreadCount(chatRoomId);
  } catch (error) {
    if ([403, 404, 409].includes(getApiErrorStatus(error) ?? 0)) return 0;
    throw error;
  }
}

const sumCounts = (results: { data: number | undefined }[]) =>
  results.reduce((total, { data }) => total + (data ?? 0), 0);

type ChatUnreadOptions = {
  enabled: boolean;
  connected: boolean; // 실시간 연결이 됐으면 메시지가 온 방만 새로 받아서, 시간마다 받지 않아요
};

/** 모든 채팅방의 안 읽은 메시지 수를 더해요. 서버에 합계 API가 없어서 방마다 받아요. */
export function useChatUnreadTotal({ enabled, connected }: ChatUnreadOptions) {
  const { data: roomIds = [] } = useQuery({
    queryKey: chatUnreadKeys.rooms(),
    queryFn: fetchActiveRoomIds,
    enabled,
    refetchInterval: ROOMS_INTERVAL_MS,
  });
  const total = useQueries({
    queries: roomIds.map((chatRoomId) => ({
      queryKey: chatUnreadKeys.count(chatRoomId),
      queryFn: () => fetchCount(chatRoomId),
      enabled,
      refetchInterval: connected ? (false as const) : COUNT_INTERVAL_MS,
    })),
    combine: sumCounts,
  });
  return { roomIds, total };
}

/** 메시지가 왔거나 읽었을 때, 그 방의 수만 새로 받아요. 처음 보는 방이면 방 목록도 새로 받아요. */
export function refreshChatRoomUnread(chatRoomId: number) {
  const known = queryClient.getQueryData<number[]>(chatUnreadKeys.rooms());
  if (known && !known.includes(chatRoomId)) refreshChatUnreadRooms();
  void queryClient.invalidateQueries({ queryKey: chatUnreadKeys.count(chatRoomId) });
}

/** 방 목록이 바뀌었을 때 (새로 생김, 나가기, 차단과 해제) */
export function refreshChatUnreadRooms() {
  void queryClient.invalidateQueries({ queryKey: chatUnreadKeys.rooms() });
}

/** 앱으로 돌아왔거나 실시간 연결이 다시 됐을 때. 그사이 온 메시지를 놓치지 않게 모두 새로 받아요. */
export function refreshAllChatUnread() {
  void queryClient.invalidateQueries({ queryKey: chatUnreadKeys.all });
}
