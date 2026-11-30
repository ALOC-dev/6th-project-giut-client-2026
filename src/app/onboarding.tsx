import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingScreen } from '@/screens/onboarding';
import { hasCompletedStudentVerification } from '@/screens/student-verify';

export default function OnboardingRoute() {
  const insets = useSafeAreaInsets();
  const loginLockRef = useRef(false);
  // TODO: 실제 로그인 응답의 학생 인증 상태를 우선 사용하도록 교체한다.
  const handleLogin = useCallback(async () => {
    if (loginLockRef.current) return;
    loginLockRef.current = true;
    const verified = __DEV__ ? false : await hasCompletedStudentVerification();
    router.replace(verified ? '/' : '/student-verify');
    loginLockRef.current = false;
  }, []);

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
