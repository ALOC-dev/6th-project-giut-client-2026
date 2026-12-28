import { useState } from 'react';

import { createNotificationMocks, NotificationScreen } from '@/screens/notification';

// 알림함 (홈과 공모전 탭의 종 버튼에서 열려요)
export default function NotificationsRoute() {
  // 아직 목업이에요. TODO: 알림 API가 생기면 교체
  const [notifications, setNotifications] = useState(() => createNotificationMocks());

  const readAll = () => {
    const readAt = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((notification) =>
        notification.read ? notification : { ...notification, read: true, readAt },
      ),
    );
  };

  return <NotificationScreen notifications={notifications} onReadAll={readAll} />;
}
