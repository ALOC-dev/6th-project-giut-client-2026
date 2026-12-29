import {
  NotificationScreen,
  useNotificationActions,
  useNotifications,
} from '@/screens/notification';

// 알림함 (홈과 공모전 탭의 종 버튼에서 열려요)
export default function NotificationsRoute() {
  // 아직 목업이에요. 읽음 상태는 종 버튼과 함께 봐요
  const { notifications, answers } = useNotifications();
  const { read, readAll, respond } = useNotificationActions();

  return (
    <NotificationScreen
      notifications={notifications}
      answers={answers}
      onReadAll={readAll}
      onPressNotification={read}
      onRespond={respond}
    />
  );
}
