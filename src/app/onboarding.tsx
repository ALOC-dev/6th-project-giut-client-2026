import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getUniversityVerified } from '@/api';
import { clearQueryCache } from '@/api/queryClient';
import { OnboardingScreen, useSocialLogin } from '@/screens/onboarding';
import { getPendingTeamInvite, toTeamInviteHref } from '@/utils/teamInviteLink';

async function getPostLoginRoute(): Promise<Href> {
  // 로그인 전에 초대 링크를 열었으면 초대 화면으로 이어가요 (학교 인증이 필요하면 초대 화면이 안내해요)
  const invite = getPendingTeamInvite();
  if (invite) return toTeamInviteHref(invite);

  try {
    return (await getUniversityVerified()) ? '/' : '/student-verify';
  } catch {
    return '/';
  }
}

// 로그인에 성공한 뒤 공통으로 하는 일 (카카오, Apple 모두)
async function finishLogin() {
  // 이전에 로그인했던 사람의 데이터가 남아 있지 않게 비워요
  clearQueryCache();
  router.replace(await getPostLoginRoute());
}

export default function OnboardingRoute() {
  const insets = useSafeAreaInsets();
  const { isKakaoLoading, isAppleLoading, loginWithKakao, loginWithApple } =
    useSocialLogin(finishLogin);

  // TODO: 약관 URL 또는 내부 화면 확정 후 onTerms와 onPrivacy를 연결한다.

  return (
    <>
      <StatusBar style="dark" />
      <OnboardingScreen
        topInset={insets.top}
        bottomInset={insets.bottom}
        isKakaoLoading={isKakaoLoading}
        isAppleLoading={isAppleLoading}
        onKakao={loginWithKakao}
        onApple={loginWithApple}
      />
    </>
  );
}
