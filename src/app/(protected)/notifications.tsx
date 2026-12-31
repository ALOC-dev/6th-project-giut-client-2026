import { useMemo, useState } from 'react';

import {
  useNotificationPages,
  useReadAllNotifications,
  useReadNotification,
  useUnreadNotificationCount,
} from '@/api/notification';
import {
  NotificationScreen,
  type AppNotification,
  type NotificationAnswer,
  type NotificationAnswers,
} from '@/screens/notification';

// 알림함 (홈과 공모전 탭의 종 버튼에서 열려요)
export default function NotificationsRoute() {
  const pages = useNotificationPages();
  const unreadCount = useUnreadNotificationCount();
  const { mutate: readNotification } = useReadNotification();
  const { mutate: readAll } = useReadAllNotifications();

  // 서버는 커서 방식이라 페이지끼리 겹치지 않아요
  const notifications = useMemo(
    () => pages.data?.pages.flatMap((page) => page.notifications),
    [pages.data],
  );

  // TODO: 수락/거절 API는 다음 단계에서 연결해요. 그전까지는 이 화면에서만 버튼을 숨겨요
  const [answers, setAnswers] = useState<NotificationAnswers>({});

  // 읽으면 종 버튼과 알림 목록이 함께 바뀌어요. 실패하면 되돌려요
  const read = (notification: AppNotification) => {
    if (!notification.read) readNotification(notification.id);
  };

  const respond = (notification: AppNotification, answer: NotificationAnswer) => {
    read(notification);
    setAnswers((current) => ({ ...current, [notification.id]: answer }));
  };

  return (
    <NotificationScreen
      notifications={notifications}
      unreadCount={unreadCount.data}
      isError={pages.isError && !pages.data}
      onRetry={() => void pages.refetch()}
      hasNextPage={pages.hasNextPage}
      isFetchingNextPage={pages.isFetchingNextPage}
      loadMoreError={pages.isFetchNextPageError}
      // 이미 받는 중이면 같은 요청을 다시 보내지 않아요
      onLoadMore={() => void pages.fetchNextPage({ cancelRefetch: false })}
      answers={answers}
      onReadAll={() => readAll()}
      onPressNotification={read}
      onRespond={respond}
    />
  );
}
