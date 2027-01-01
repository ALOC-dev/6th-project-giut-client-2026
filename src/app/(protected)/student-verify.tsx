import { isAxiosError } from 'axios';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getApiErrorMessage, sendUniversityEmailCode, verifyUniversityEmailCode } from '@/api';
import { queryClient } from '@/api/queryClient';
import { registerForPushNotifications } from '@/push';
import { type StudentVerifyResult, StudentVerifyScreen } from '@/screens/student-verify';
import {
  getPendingTeamInvite,
  setPendingTeamInvite,
  toTeamInviteHref,
} from '@/utils/teamInviteLink';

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
  if (result.ok) {
    void queryClient.invalidateQueries();
    // 학교 인증 전에는 서버가 푸시 등록을 막아서(403), 인증이 끝나면 다시 등록해요
    void registerForPushNotifications();
  }
  return result;
}

export default function StudentVerifyRoute() {
  const insets = useSafeAreaInsets();
  const exitAlertOpenRef = useRef(false);
  // 인증 화면을 떠난 뒤 갈 곳. 정해지면 뒤로 가기 막기를 풀고 이동해요
  // invite: 초대장 화면에서 학교 인증하러 왔으면 그 초대장으로 돌아가요
  // backToInvite: 초대장에서 왔는데 인증을 미뤘으면, 홈을 새로 열지 않고 그 초대장으로 돌아가요
  //   (초대장 위에 홈을 열면 홈 → 초대장 → 홈으로 화면이 겹겹이 쌓여요)
  const [nextRoute, setNextRoute] = useState<'/' | '/profile-create' | 'invite' | 'backToInvite'>();

  useEffect(() => {
    if (!nextRoute) return;
    if (nextRoute === 'backToInvite') {
      if (router.canGoBack()) router.back();
      else router.replace('/');
      return;
    }
    if (nextRoute !== 'invite') {
      router.replace(nextRoute);
      return;
    }
    // 초대장 화면이 바로 뒤에 있으면 돌아가요. 인증 성공 때 조회 결과를 다시 받아서 초대장이 새로 열려요
    const invite = getPendingTeamInvite();
    setPendingTeamInvite(null);
    if (router.canGoBack()) router.back();
    else if (invite) router.replace(toTeamInviteHref(invite));
    else router.replace('/');
  }, [nextRoute]);

  // 나중에 하기: 홈으로 (인증하지 않으면 프로필을 만들 수 없어요)
  // 초대장에서 왔으면 그 초대장으로 돌아가요. 인증을 미뤘으니 로그인 후 이어가기용 기억은 지워요
  const handleFinish = useCallback(() => {
    const fromInvite = getPendingTeamInvite() !== null;
    setPendingTeamInvite(null);
    setNextRoute(fromInvite ? 'backToInvite' : '/');
  }, []);
  // 인증 완료 후 시작하기: 초대장에서 왔으면 초대장으로, 아니면 이어서 프로필 만들기로
  const handleVerifiedStart = useCallback(
    () => setNextRoute(getPendingTeamInvite() ? 'invite' : '/profile-create'),
    [],
  );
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
