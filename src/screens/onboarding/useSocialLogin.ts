import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';

import {
  AppleSignInError,
  type AppleSignInErrorKind,
  isAppleSignInAvailable,
  KakaoSignInError,
  signInWithApple,
  signInWithKakao,
} from '@/auth';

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

function alertKakaoError(error: unknown) {
  if (!(error instanceof KakaoSignInError)) {
    Alert.alert('카카오 로그인에 실패했어요', '잠시 후 다시 시도해 주세요.');
    return;
  }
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
    Alert.alert('로그인 정보를 저장하지 못했어요', '기기 상태를 확인한 뒤 다시 시도해 주세요.');
    return;
  }
  Alert.alert('로그인 정보를 확인하지 못했어요', '네트워크 연결을 확인하고 다시 시도해 주세요.');
}

function alertAppleError(error: unknown) {
  if (!(error instanceof AppleSignInError)) {
    Alert.alert('Apple 로그인에 실패했어요', '잠시 후 다시 시도해 주세요.');
    return;
  }
  if (error.kind === 'cancelled') return;
  const [title, message] = APPLE_SIGN_IN_ERROR_COPY[error.kind];
  Alert.alert(title, message);
}

// 카카오, Apple 로그인 버튼이 하는 일 (온보딩, 초대장 화면에서 같이 써요)
// 로그인에 성공하면 onSuccess를 불러요. 실패하면 알림창으로 알려요
export function useSocialLogin(onSuccess: () => Promise<void> | void) {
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

  const loginWithKakao = useCallback(async () => {
    if (loginLockRef.current) return;
    loginLockRef.current = true;
    setIsKakaoLoading(true);

    try {
      if (Platform.OS === 'web') {
        Alert.alert('모바일 앱에서 로그인해 주세요.');
        return;
      }
      await signInWithKakao();
      await onSuccess();
    } catch (error) {
      alertKakaoError(error);
    } finally {
      loginLockRef.current = false;
      setIsKakaoLoading(false);
    }
  }, [onSuccess]);

  const loginWithApple = useCallback(async () => {
    if (loginLockRef.current) return;
    loginLockRef.current = true;
    setIsAppleLoading(true);

    try {
      await signInWithApple();
      await onSuccess();
    } catch (error) {
      alertAppleError(error);
    } finally {
      loginLockRef.current = false;
      setIsAppleLoading(false);
    }
  }, [onSuccess]);

  return {
    isKakaoLoading,
    isAppleLoading,
    loginWithKakao,
    // Apple 로그인을 쓸 수 없는 기기면 undefined라서 버튼이 숨어요
    loginWithApple: isAppleAvailable ? loginWithApple : undefined,
  };
}
