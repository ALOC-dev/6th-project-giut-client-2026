import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getUniversityVerified } from '@/api';
import { clearQueryCache } from '@/api/queryClient';
import {
  AppleSignInError,
  type AppleSignInErrorKind,
  isAppleSignInAvailable,
  KakaoSignInError,
  signInWithApple,
  signInWithKakao,
} from '@/auth';
import { OnboardingScreen } from '@/screens/onboarding';
import {
  forgetStudentVerification,
  hasCompletedStudentVerification,
  rememberStudentVerification,
} from '@/screens/student-verify';

async function getPostLoginRoute(): Promise<'/' | '/student-verify'> {
  try {
    if (!(await getUniversityVerified())) {
      await forgetStudentVerification().catch(() => undefined);
      return '/student-verify';
    }
    await rememberStudentVerification().catch(() => undefined);
    return '/';
  } catch {
    return (await hasCompletedStudentVerification()) ? '/' : '/student-verify';
  }
}

// 로그인에 성공한 뒤 공통으로 하는 일 (카카오, Apple 모두)
async function finishLogin() {
  // 이전에 로그인했던 사람의 데이터가 남아 있지 않게 비워요
  clearQueryCache();
  router.replace(await getPostLoginRoute());
}

const APPLE_SIGN_IN_ERROR_COPY: Record<
  Exclude<AppleSignInErrorKind, 'cancelled'>,
  [title: string, message: string]
> = {
  sdk: ['Apple 로그인을 시작하지 못했어요', '잠시 후 다시 시도해 주세요.'],
  network: ['로그인 정보를 확인하지 못했어요', '네트워크 연결을 확인하고 다시 시도해 주세요.'],
  unauthorized: ['Apple 로그인에 실패했어요', '다시 로그인해 주세요.'],
  conflict: ['이미 다른 방법으로 가입한 이메일이에요', '처음 가입한 방법으로 로그인해 주세요.'],
  server: ['Apple 로그인에 실패했어요', '잠시 후 다시 시도해 주세요.'],
  response: ['로그인 정보를 확인하지 못했어요', '잠시 후 다시 시도해 주세요.'],
  storage: ['로그인 정보를 저장하지 못했어요', '기기 상태를 확인한 뒤 다시 시도해 주세요.'],
};

export default function OnboardingRoute() {
  const insets = useSafeAreaInsets();
  const loginLockRef = useRef(false);
  const [isKakaoLoading, setIsKakaoLoading] = useState(false);
  const [isAppleLoading, setIsAppleLoading] = useState(false);
  const [isAppleAvailable, setIsAppleAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    void isAppleSignInAvailable().then((available) => {
      if (active) setIsAppleAvailable(available);
    });
    return () => {
      active = false;
    };
  }, []);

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
      await finishLogin();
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

  const handleAppleLogin = useCallback(async () => {
    if (loginLockRef.current) return;
    loginLockRef.current = true;
    setIsAppleLoading(true);

    try {
      await signInWithApple();
      await finishLogin();
    } catch (error) {
      if (error instanceof AppleSignInError) {
        if (error.kind === 'cancelled') return;

        const [title, message] = APPLE_SIGN_IN_ERROR_COPY[error.kind];
        Alert.alert(title, message);
        return;
      }

      Alert.alert('Apple 로그인에 실패했어요', '잠시 후 다시 시도해 주세요.');
    } finally {
      loginLockRef.current = false;
      setIsAppleLoading(false);
    }
  }, []);

  // TODO: 약관 URL 또는 내부 화면 확정 후 onTerms와 onPrivacy를 연결한다.

  return (
    <>
      <StatusBar style="dark" />
      <OnboardingScreen
        topInset={insets.top}
        bottomInset={insets.bottom}
        isKakaoLoading={isKakaoLoading}
        isAppleLoading={isAppleLoading}
        onKakao={handleKakaoLogin}
        onApple={isAppleAvailable ? handleAppleLogin : undefined}
      />
    </>
  );
}
