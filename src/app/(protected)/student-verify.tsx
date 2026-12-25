import { isAxiosError } from 'axios';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getApiErrorMessage, sendUniversityEmailCode, verifyUniversityEmailCode } from '@/api';
import { queryClient } from '@/api/queryClient';
import { type StudentVerifyResult, StudentVerifyScreen } from '@/screens/student-verify';

async function toVerifyResult(request: Promise<unknown>): Promise<StudentVerifyResult> {
  try {
    await request;
    return { ok: true };
  } catch (error) {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    if (status !== undefined && status >= 500) return { ok: false };
    return { ok: false, message: getApiErrorMessage(error) ?? undefined };
  }
}

function requestCode(email: string) {
  return toVerifyResult(sendUniversityEmailCode(email));
}

async function verifyCode(email: string, code: string) {
  const result = await toVerifyResult(verifyUniversityEmailCode(email, code));
  if (result.ok) void queryClient.invalidateQueries();
  return result;
}

export default function StudentVerifyRoute() {
  const insets = useSafeAreaInsets();
  const exitAlertOpenRef = useRef(false);
  // 인증 화면을 떠난 뒤 갈 곳. 정해지면 뒤로 가기 막기를 풀고 이동해요
  const [nextRoute, setNextRoute] = useState<'/' | '/profile-create'>();

  useEffect(() => {
    if (nextRoute) router.replace(nextRoute);
  }, [nextRoute]);

  // 나중에 하기: 홈으로 (인증하지 않으면 프로필을 만들 수 없어요)
  const handleFinish = useCallback(() => setNextRoute('/'), []);
  // 인증 완료 후 시작하기: 이어서 프로필 만들기로
  const handleVerifiedStart = useCallback(() => setNextRoute('/profile-create'), []);
  const handleExit = useCallback(() => {
    if (exitAlertOpenRef.current) return;
    exitAlertOpenRef.current = true;

    Alert.alert(
      '학생 인증을 나중에 하시겠어요?',
      '인증을 완료하기 전에는 일부 기능 이용이 제한될 수 있어요.',
      [
        {
          text: '계속 인증하기',
          style: 'cancel',
          onPress: () => {
            exitAlertOpenRef.current = false;
          },
        },
        {
          text: '나중에 하기',
          onPress: () => {
            exitAlertOpenRef.current = false;
            handleFinish();
          },
        },
      ],
      {
        cancelable: true,
        onDismiss: () => {
          exitAlertOpenRef.current = false;
        },
      },
    );
  }, [handleFinish]);

  return (
    <>
      <StatusBar style="dark" />
      <StudentVerifyScreen
        topInset={insets.top}
        bottomInset={insets.bottom}
        allowRemoval={nextRoute !== undefined}
        onExit={handleExit}
        onLater={handleExit}
        onRequestCode={requestCode}
        onVerify={verifyCode}
        onDone={handleVerifiedStart}
      />
    </>
  );
}
