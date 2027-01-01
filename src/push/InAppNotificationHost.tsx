import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FullWindowOverlay } from 'react-native-screens';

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
 * iOS에서는 바텀시트나 전체 화면 모달 위에도 보이게 맨 위 창(FullWindowOverlay)에 그려요.
 * 안드로이드는 푸시를 아직 붙이지 않아서 그냥 그려요.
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

  const card = (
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
  if (Platform.OS !== 'ios') return card;
  // 스크린리더가 카드만 읽고 갇히지 않게, 아래 화면도 계속 읽을 수 있게 둬요
  return (
    <FullWindowOverlay unstable_accessibilityContainerViewIsModal={false}>{card}</FullWindowOverlay>
  );
}
