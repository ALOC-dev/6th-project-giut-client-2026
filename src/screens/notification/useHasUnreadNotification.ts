import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

import { useUnreadNotificationCount } from '@/api/notification';

// 종 버튼의 파란 점. 서버가 센 안 읽은 알림 수를 봐요
// 홈과 공모전 탭은 계속 떠 있어서, 다시 볼 때마다 새로 받아 새 알림을 놓치지 않게 해요
export function useHasUnreadNotification() {
  const { data, refetch } = useUnreadNotificationCount();
  const focusedRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      // 처음 볼 때는 위에서 이미 받고 있어요
      if (focusedRef.current) void refetch();
      focusedRef.current = true;
    }, [refetch]),
  );

  return (data ?? 0) > 0;
}
