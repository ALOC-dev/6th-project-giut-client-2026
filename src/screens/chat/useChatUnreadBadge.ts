import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { subscribeToChatRooms } from '@/api/chatSocket';
import {
  refreshAllChatUnread,
  refreshChatRoomUnread,
  useChatUnreadTotal,
} from '@/api/chatUnreadQueries';
import { useVerificationStatus } from '@/verification';

/**
 * 하단 채팅 탭에 보여줄 안 읽은 메시지 수. 탭 화면에 한 번만 둬요.
 * 어느 화면을 보고 있어도 바로 바뀌게, 앱을 보는 동안 모든 방의 새 메시지를 받아요.
 */
export function useChatUnreadBadge() {
  // 학생 인증 전에는 채팅을 쓸 수 없어요
  const verified = useVerificationStatus() === 'open';
  const [appActive, setAppActive] = useState(AppState.currentState !== 'background');
  const [connected, setConnected] = useState(false);
  const enabled = verified && appActive;
  const { roomIds, total } = useChatUnreadTotal({ enabled, connected });
  // 방이 그대로면 연결을 다시 만들지 않게 글자로 둬요
  const subscribedIds = roomIds.join(',');

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      setAppActive(next !== 'background');
      if (next === 'active') refreshAllChatUnread();
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!enabled || !subscribedIds) return;
    const unsubscribe = subscribeToChatRooms({
      chatRoomIds: subscribedIds.split(',').map(Number),
      stopOnReject: true,
      onMessage: (message) => refreshChatRoomUnread(message.chatRoomId),
      onStatusChange: (next) => {
        setConnected(next === 'connected');
        // 연결되기 전에 온 메시지를 놓치지 않게 한 번 더 받아요
        if (next === 'connected') refreshAllChatUnread();
      },
    });
    return () => {
      unsubscribe();
      setConnected(false);
    };
  }, [enabled, subscribedIds]);

  return verified ? total : 0;
}
