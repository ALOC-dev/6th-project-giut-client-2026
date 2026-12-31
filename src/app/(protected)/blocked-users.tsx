import { useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { useBlockedUsers, useUnblockUser, type BlockedUser } from '@/api/profile';
import { useToast } from '@/components/ui';
import { BlockedUsersScreen } from '@/screens/blocked-users';

export default function BlockedUsersRoute() {
  const pages = useBlockedUsers();
  const { mutateAsync: unblock } = useUnblockUser();
  const { show: showToast, props: toastProps } = useToast();
  // 여러 명을 잇달아 해제할 수 있어서 사람마다 따로 기억해요. 빠른 두 번 누름은 ref로 막아요
  const [unblockingIds, setUnblockingIds] = useState<number[]>([]);
  const pending = useRef(new Set<number>());

  const users = useMemo(() => pages.data?.pages.flatMap((page) => page.users), [pages.data]);

  const handleUnblock = async ({ userId, nickname }: BlockedUser) => {
    if (pending.current.has(userId)) return;
    pending.current.add(userId);
    setUnblockingIds((ids) => [...ids, userId]);
    try {
      await unblock(userId);
      showToast(`${nickname}님의 차단을 해제했어요`);
    } catch {
      showToast('차단을 해제하지 못했어요');
    } finally {
      pending.current.delete(userId);
      setUnblockingIds((ids) => ids.filter((id) => id !== userId));
    }
  };

  const confirmUnblock = (user: BlockedUser) =>
    Alert.alert(
      `${user.nickname}님의 차단을 해제할까요?`,
      '서로의 프로필을 다시 볼 수 있어요. 상대도 나를 차단했다면 계속 볼 수 없어요.',
      [
        { text: '취소', style: 'cancel' },
        { text: '차단 해제', onPress: () => void handleUnblock(user) },
      ],
    );

  return (
    <BlockedUsersScreen
      users={users}
      isError={pages.isError}
      onRetry={() => void pages.refetch()}
      hasNextPage={pages.hasNextPage}
      isFetchingNextPage={pages.isFetchingNextPage}
      loadMoreError={pages.isFetchNextPageError}
      onLoadMore={() => void pages.fetchNextPage()}
      unblockingIds={unblockingIds}
      onPressUnblock={confirmUnblock}
      toast={toastProps}
    />
  );
}
