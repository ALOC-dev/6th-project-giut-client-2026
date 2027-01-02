import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getUniversityVerified } from '@/api';
import { clearQueryCache } from '@/api/queryClient';
import { OnboardingScreen, useSocialLogin } from '@/screens/onboarding';
import { clearRecentSearches } from '@/screens/search/recentSearches';
import { LEGAL_LINKS } from '@/utils/legalLinks';
import { openExternalUrl } from '@/utils/link';
import { getPendingLink, toPendingLinkHref } from '@/utils/pendingLink';

async function getPostLoginRoute(): Promise<Href> {
  // 로그인 전에 팀 초대나 프로필 공유 링크를 열었으면 그 화면으로 이어가요 (학교 인증이 필요하면 그 화면이 안내해요)
  const link = getPendingLink();
  if (link) return toPendingLinkHref(link);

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
  // 최근 검색어도 이 기기에 남아 있어서 함께 지워요 (실패해도 로그인은 이어가요)
  await clearRecentSearches().catch(() => undefined);
  const route = await getPostLoginRoute();
  // 카카오 로그인은 돌아올 때 /oauth 화면이 온보딩 위에 쌓여요
  // replace는 맨 위 화면만 바꿔서 온보딩이 아래에 남고, 스와이프하면 온보딩으로 돌아가요
  // 쌓인 화면을 먼저 모두 닫고 온보딩 자리를 바꿔서, 로그인 뒤에는 뒤로 갈 곳이 없게 해요
  if (router.canDismiss()) router.dismissAll();
  router.replace(route);
}

export default function OnboardingRoute() {
  const insets = useSafeAreaInsets();
  const { isKakaoLoading, isAppleLoading, loginWithKakao, loginWithApple } =
    useSocialLogin(finishLogin);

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
        onTerms={() => void openExternalUrl(LEGAL_LINKS.terms)}
        onPrivacy={() => void openExternalUrl(LEGAL_LINKS.privacy)}
      />
    </>
  );
}
