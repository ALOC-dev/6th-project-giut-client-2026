import { router } from 'expo-router';
import { useRef, useState } from 'react';

import { logout, withdraw } from '@/api/accountApi';
import { addAuthExpiredHandler } from '@/api/client';
import { getApiErrorStatus } from '@/api/errors';
import type { SocialProvider } from '@/api';
import { useToast } from '@/components/ui';
import { unregisterForPushNotifications } from '@/push';
import { chooseLinkProvider, signInToLink } from '@/screens/account-link';
import {
  alertWithdrawFailed,
  confirmLogout,
  confirmWithdraw,
  endSession,
  SettingsScreen,
  type SettingsBusy,
} from '@/screens/settings';
import { LEGAL_LINKS } from '@/utils/legalLinks';
import { openExternalUrl } from '@/utils/link';
import { showVerifyRequired, useVerificationLock } from '@/verification';

export default function SettingsRoute() {
  const locked = useVerificationLock();
  const toast = useToast();
  const [busy, setBusy] = useState<SettingsBusy>(null);
  const pending = useRef(false);

  const handleLink = async (provider: SocialProvider) => {
    if (pending.current) return;
    pending.current = true;
    setBusy('link');
    try {
      if (await signInToLink(provider)) router.push('/account-link');
    } finally {
      pending.current = false;
      setBusy(null);
    }
  };

  const handleLogout = async () => {
    if (pending.current) return;
    pending.current = true;
    setBusy('logout');
    // 이미 만료된 로그인이면 만료 처리도 온보딩으로 보내요. 두 번 이동하지 않게 이동은 아래에서만 해요
    const removeExpiredHandler = addAuthExpiredHandler(() => undefined);
    try {
      // 로그인 토큰이 살아 있을 때 이 기기로 푸시를 그만 보내게 해요. 실패해도 로그아웃은 이어가요
      await unregisterForPushNotifications();
      // 인터넷이 끊겨도 이 기기에서는 로그아웃할 수 있게, 서버 요청이 실패해도 이어가요
      await logout().catch(() => undefined);
      await endSession();
      router.replace('/onboarding');
    } catch {
      toast.show('로그아웃하지 못했어요');
    } finally {
      removeExpiredHandler();
      pending.current = false;
      setBusy(null);
    }
  };

  const handleWithdraw = async () => {
    if (pending.current) return;
    pending.current = true;
    setBusy('withdraw');
    try {
      await withdraw();
      // 이미 탈퇴돼서 되돌릴 수 없어요. 기기 정보를 못 지워도 온보딩으로 보내요
      await endSession().catch(() => undefined);
      router.replace('/onboarding');
    } catch (error) {
      // 로그인이 만료됐으면 만료 처리가 온보딩으로 보내서 따로 알리지 않아요
      if (getApiErrorStatus(error) !== 401) alertWithdrawFailed(error);
    } finally {
      pending.current = false;
      setBusy(null);
    }
  };

  return (
    <SettingsScreen
      busy={busy}
      locked={locked}
      onPressNotificationSettings={
        locked ? showVerifyRequired : () => router.push('/notification-settings')
      }
      onPressAccountLink={
        locked
          ? showVerifyRequired
          : () => void chooseLinkProvider((provider) => void handleLink(provider))
      }
      onPressBlockedUsers={locked ? showVerifyRequired : () => router.push('/blocked-users')}
      onPressInquiry={() => router.push('/inquiry')}
      onPressTerms={() => void openExternalUrl(LEGAL_LINKS.terms)}
      onPressPrivacy={() => void openExternalUrl(LEGAL_LINKS.privacy)}
      onPressLogout={() => confirmLogout(() => void handleLogout())}
      onPressWithdraw={() => confirmWithdraw(() => void handleWithdraw())}
      toast={toast.props}
    />
  );
}
