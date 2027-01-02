import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getApiErrorMessage, getLinkableProvider, pendingAccountApi } from '@/api';
import { getApiErrorStatus } from '@/api/errors';
import { completeAccountLink, getPendingAccount, setPendingAccount } from '@/screens/account-link';
import {
  type AccountLinkResult,
  type StudentVerifyResult,
  StudentVerifyScreen,
} from '@/screens/student-verify';

// 로그인한 지 오래돼 연결할 계정의 토큰이 만료됐거나, 연결은 됐는데 응답을 놓친 경우
const SIGN_IN_AGAIN = '연결할 계정의 로그인이 끝났어요. 설정에서 다시 시작해주세요.';

function toFailure(error: unknown) {
  const message =
    getApiErrorStatus(error) === 401 ? SIGN_IN_AGAIN : (getApiErrorMessage(error) ?? undefined);
  return { ok: false as const, message };
}

// 설정에서 카카오나 Apple을 지금 계정에 연결하는 화면
// 모든 요청은 연결할 계정의 토큰으로 보내요. 그만둬도 지금 로그인은 그대로예요
export default function AccountLinkRoute() {
  const insets = useSafeAreaInsets();
  const [account] = useState(getPendingAccount);
  const [nextRoute, setNextRoute] = useState<'back' | '/onboarding' | undefined>(
    account ? undefined : 'back',
  );

  useEffect(() => () => setPendingAccount(null), []);

  useEffect(() => {
    if (!nextRoute) return;
    if (nextRoute === '/onboarding') router.replace('/onboarding');
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [nextRoute]);

  const leave = useCallback(() => setNextRoute('back'), []);

  if (!account) return null;
  const { accessToken } = account;

  const requestCode = async (email: string): Promise<StudentVerifyResult> => {
    try {
      await pendingAccountApi.sendCode(accessToken, email);
      return { ok: true };
    } catch (error) {
      return toFailure(error);
    }
  };

  const verifyCode = async (email: string, code: string): Promise<StudentVerifyResult> => {
    try {
      await pendingAccountApi.verifyCode(accessToken, email, code);
      // 아무도 쓰지 않은 학교 이메일이라 연결할 계정을 찾지 못하고, 새 계정이 인증됐어요
      return {
        ok: false,
        message: '지금 계정에서 인증한 학교 이메일이 아니라서 연결하지 못했어요. 문의해주세요.',
      };
    } catch (error) {
      return { ...toFailure(error), linkTo: getLinkableProvider(error) ?? undefined };
    }
  };

  const link = async (): Promise<AccountLinkResult> => {
    let status: number | null = null;
    const result = await completeAccountLink(
      () =>
        pendingAccountApi.link(accessToken).catch((error: unknown) => {
          status = getApiErrorStatus(error);
          throw error;
        }),
      () => {
        Alert.alert('다시 로그인해 주세요', '계정 연결을 확인하려면 다시 로그인해야 해요.');
        setNextRoute('/onboarding');
      },
    );
    return status === 401 && !result.ok ? { ...result, message: SIGN_IN_AGAIN } : result;
  };

  return (
    <>
      <StatusBar style="dark" />
      <StudentVerifyScreen
        purpose="link"
        topInset={insets.top}
        bottomInset={insets.bottom}
        allowRemoval={nextRoute !== undefined}
        onExit={leave}
        onLater={leave}
        onRequestCode={requestCode}
        onVerify={verifyCode}
        onLinkAccount={link}
        onDone={leave}
      />
    </>
  );
}
