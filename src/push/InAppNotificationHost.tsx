import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { InAppNotificationCard } from '@/components/notification/InAppNotificationCard';
import { getNotificationKind } from '@/screens/notification/notification';

import { openInAppNotice } from './foregroundPush';
import {
  dismissInAppNotice,
  registerInAppNoticeHost,
  setVisiblePath,
  useInAppNotice,
} from './inAppNotice';

/**
 * 앱을 보는 중에 온 푸시를 띄우는 곳. 로그인된 화면 위에 한 번만 둬요.
 * 이게 떠 있는 동안에는 시스템 배너 대신 이 카드가 떠요.
 */
export function InAppNotificationHost() {
  const notice = useInAppNotice();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  useEffect(() => registerInAppNoticeHost(), []);

  useEffect(() => {
    setVisiblePath(pathname);
  }, [pathname]);

  if (!notice) return null;
  const { label, Icon, tone } = getNotificationKind(notice.type ?? '');

  return (
    <InAppNotificationCard
      key={notice.key}
      label={label}
      Icon={Icon}
      tone={tone}
      title={notice.title}
      body={notice.body}
      topInset={insets.top}
      onPress={() => openInAppNotice(notice)}
      onDismiss={() => dismissInAppNotice(notice.key)}
    />
  );
}
