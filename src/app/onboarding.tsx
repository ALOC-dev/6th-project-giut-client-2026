import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { clearQueryCache } from '@/api/queryClient';
import { KakaoSignInError, signInWithKakao } from '@/auth';
import { OnboardingScreen } from '@/screens/onboarding';
import { hasCompletedStudentVerification } from '@/screens/student-verify';

async function getPostLoginRoute(): Promise<'/' | '/student-verify'> {
  if (__DEV__) return '/student-verify';

  try {
    return (await hasCompletedStudentVerification()) ? '/' : '/student-verify';
  } catch {
    return '/';
  }
}

export default function OnboardingRoute() {
  const insets = useSafeAreaInsets();
  const loginLockRef = useRef(false);
  const [isKakaoLoading, setIsKakaoLoading] = useState(false);
  const handleKakaoLogin = useCallback(async () => {
    if (loginLockRef.current) return;
    loginLockRef.current = true;
    setIsKakaoLoading(true);

    try {
      if (Platform.OS === 'web') {
        Alert.alert('모바일 앱에서 로그인해 주세요.');
        return;
      }

      await signInWithKakao();
      // 이전에 로그인했던 사람의 데이터가 남아 있지 않게 비워요
      clearQueryCache();
      // TODO: 실제 로그인 응답의 학생 인증 상태를 우선 사용하도록 교체한다.
      router.replace(await getPostLoginRoute());
    } catch (error) {
      if (error instanceof KakaoSignInError) {
        if (error.kind === 'cancelled') return;

        if (error.kind === 'sdk') {
          Alert.alert('카카오 로그인을 시작하지 못했어요', '잠시 후 다시 시도해 주세요.');
          return;
        }

        if (error.kind === 'response') {
          Alert.alert('로그인 정보를 확인하지 못했어요', '잠시 후 다시 시도해 주세요.');
          return;
        }

        if (error.kind === 'storage') {
          Alert.alert(
            '로그인 정보를 저장하지 못했어요',
            '기기 상태를 확인한 뒤 다시 시도해 주세요.',
          );
          return;
        }

        Alert.alert(
          '로그인 정보를 확인하지 못했어요',
          '네트워크 연결을 확인하고 다시 시도해 주세요.',
        );
        return;
      }

      Alert.alert('카카오 로그인에 실패했어요', '잠시 후 다시 시도해 주세요.');
    } finally {
      loginLockRef.current = false;
      setIsKakaoLoading(false);
    }
  }, []);

  const handleAppleLogin = useCallback(() => {
    Alert.alert('Apple 로그인은 준비 중이에요.');
  }, []);

  // TODO: 약관 URL 또는 내부 화면 확정 후 onTerms와 onPrivacy를 연결한다.

  return (
    <>
      <StatusBar style="dark" />
      <OnboardingScreen
        topInset={insets.top}
        bottomInset={insets.bottom}
        isKakaoLoading={isKakaoLoading}
        onKakao={handleKakaoLogin}
        onApple={handleAppleLogin}
      />
    </>
  );
}
