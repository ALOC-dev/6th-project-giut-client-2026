import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingScreen } from '@/screens/onboarding';

export default function OnboardingRoute() {
  const insets = useSafeAreaInsets();
  // TODO: 소셜 로그인 연동 후 인증 성공 결과를 확인한 뒤 홈으로 이동하도록 교체한다.
  const handleLogin = useCallback(() => router.replace('/'), []);

  // TODO: 약관 URL 또는 내부 화면 확정 후 onTerms와 onPrivacy를 연결한다.

  return (
    <>
      <StatusBar style="dark" />
      <OnboardingScreen
        topInset={insets.top}
        bottomInset={insets.bottom}
        onKakao={handleLogin}
        onApple={handleLogin}
      />
    </>
  );
}
