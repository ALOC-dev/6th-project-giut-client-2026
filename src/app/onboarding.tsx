import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingScreen } from '@/screens/onboarding';

export default function OnboardingRoute() {
  const insets = useSafeAreaInsets();
  const handleLogin = useCallback(() => router.replace('/'), []);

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
