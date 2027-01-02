import { isAxiosError } from 'axios';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  getApiErrorMessage,
  getLinkableProvider,
  linkAccount,
  sendUniversityEmailCode,
  verifyUniversityEmailCode,
} from '@/api';
import { queryClient } from '@/api/queryClient';
import { registerForPushNotifications } from '@/push';
import { completeAccountLink } from '@/screens/account-link';
import { type StudentVerifyResult, StudentVerifyScreen } from '@/screens/student-verify';
import { LEGAL_LINKS } from '@/utils/legalLinks';
import { openExternalUrl } from '@/utils/link';
import { getPendingLink, setPendingLink, toPendingLinkHref } from '@/utils/pendingLink';
import { verificationKey } from '@/verification';

async function toVerifyResult(request: Promise<unknown>): Promise<StudentVerifyResult> {
  try {
    await request;
    return { ok: true };
  } catch (error) {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    if (status !== undefined && status >= 500) return { ok: false };
    return {
      ok: false,
      message: getApiErrorMessage(error) ?? undefined,
      linkTo: getLinkableProvider(error) ?? undefined,
    };
  }
}

function requestCode(email: string) {
  return toVerifyResult(sendUniversityEmailCode(email));
}

async function verifyCode(email: string, code: string) {
  const result = await toVerifyResult(verifyUniversityEmailCode(email, code));
  if (result.ok) {
    // 잠긴 화면이 조회를 기다리지 않고 바로 풀리게 해요
    queryClient.setQueryData(verificationKey, true);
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
  // link: 링크로 연 화면(초대장, 공유 프로필)에서 학교 인증하러 왔으면 그 화면으로 돌아가요
  // later: 인증을 미뤘으면 홈을 새로 열지 않고 보던 화면(초대장, 잠긴 기능이 있는 화면)으로 돌아가요
  //   (그 위에 홈을 열면 홈 → 초대장 → 홈으로 화면이 겹겹이 쌓여요)
  const [nextRoute, setNextRoute] = useState<
    'later' | '/profile-create' | 'link' | '/onboarding'
  >();

  useEffect(() => {
    if (!nextRoute) return;
    if (nextRoute === 'later') {
      // 로그인 직후라 돌아갈 곳이 없으면 홈으로
      if (router.canGoBack()) router.back();
      else router.replace('/');
      return;
    }
    if (nextRoute !== 'link') {
      router.replace(nextRoute);
      return;
    }
    // 그 화면이 바로 뒤에 있으면 돌아가요. 인증 성공 때 조회 결과를 다시 받아서 새로 열려요
    const link = getPendingLink();
    setPendingLink(null);
    if (router.canGoBack()) router.back();
    else if (link) router.replace(toPendingLinkHref(link));
    else router.replace('/');
  }, [nextRoute]);

  // 나중에 하기: 인증을 미뤘으니 로그인 후 이어가기용 기억은 지워요
  const handleFinish = useCallback(() => {
    setPendingLink(null);
    setNextRoute('later');
  }, []);
  // 인증 완료 후 시작하기: 링크로 연 화면에서 왔으면 그 화면으로, 아니면 이어서 프로필 만들기로
  const handleVerifiedStart = useCallback((linked: boolean) => {
    if (getPendingLink()) setNextRoute('link');
    // 기존 계정에 연결했으면 프로필을 새로 만들지 않고 보던 화면이나 홈으로 가요
    else setNextRoute(linked ? 'later' : '/profile-create');
  }, []);
  const handleLinkAccount = useCallback(
    () =>
      completeAccountLink(linkAccount, () => {
        Alert.alert('다시 로그인해 주세요', '계정 연결을 확인하려면 다시 로그인해야 해요.');
        setNextRoute('/onboarding');
      }),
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
        onTerms={() => void openExternalUrl(LEGAL_LINKS.studentInfoConsent)}
        onRequestCode={requestCode}
        onVerify={verifyCode}
        onLinkAccount={handleLinkAccount}
        onDone={handleVerifiedStart}
      />
    </>
  );
}
