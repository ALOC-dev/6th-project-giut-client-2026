import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { clearQueryCache } from '@/api/queryClient';
import { useAcceptTeamInvite, useTeamInvitePreview } from '@/api/team';
import { getAccessToken, restoreAuthSession } from '@/auth';
import { LoadingView } from '@/components/ui';
import { LoginSheet, useSocialLogin } from '@/screens/onboarding';
import {
  getInviteCopy,
  getInviteErrorMessage,
  TeamInviteScreen,
  toAcceptErrorView,
  toPreviewErrorView,
  type InviteView,
} from '@/screens/team-invite';
import { setPendingTeamInvite } from '@/utils/teamInviteLink';

// 초대 링크로 들어오는 화면. 로그인 전에도 열려서 (protected) 밖에 두고, 로그인 여부를 여기서 확인해요
type AuthState = 'checking' | 'in' | 'out' | 'failed';

const AUTH_FAILED_MESSAGE = '로그인 상태를 확인하지 못했어요. 잠시 후 다시 시도해주세요.';

const firstParam = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

export default function TeamInviteRoute() {
  const params = useLocalSearchParams<{ teamId?: string | string[]; token?: string | string[] }>();
  const teamId = Number(firstParam(params.teamId));
  const token = firstParam(params.token)?.trim() ?? '';
  const valid = Number.isSafeInteger(teamId) && teamId > 0 && token.length > 0;

  const insets = useSafeAreaInsets();
  const [auth, setAuth] = useState<AuthState>('checking');
  const [authAttempt, setAuthAttempt] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  // 합류하기를 누른 뒤의 결과 (합류 완료, 합류 불가 등). 없으면 미리보기 결과대로 보여줘요
  const [outcome, setOutcome] = useState<InviteView | null>(null);

  const preview = useTeamInvitePreview(teamId, token, { enabled: valid && auth === 'in' });
  const accept = useAcceptTeamInvite();

  // 화면까지 왔으면 로그인 후 이어가기용으로 기억해둔 초대는 비워요
  useEffect(() => {
    setPendingTeamInvite(null);
  }, []);

  useEffect(() => {
    let active = true;
    void restoreAuthSession().then((result) => {
      if (!active) return;
      if (result === 'authenticated') setAuth('in');
      else if (result === 'unauthenticated') setAuth('out');
      else setAuth('failed');
    });
    return () => {
      active = false;
    };
  }, [authAttempt]);

  // 로그인이 만료돼 요청이 실패하면 앱이 저장된 로그인 정보를 지워요
  // 이 화면은 로그인 보호 밖이라 로그인 화면으로 자동으로 가지 않아서, 직접 로그인 모습으로 바꿔요
  const switchToLoginIfSignedOut = useCallback(async () => {
    if (await getAccessToken()) return false;
    setOutcome(null);
    setAuth('out');
    return true;
  }, []);

  useEffect(() => {
    if (!preview.isError) return;
    let active = true;
    void getAccessToken().then((accessToken) => {
      if (!active || accessToken) return;
      setOutcome(null);
      setAuth('out');
    });
    return () => {
      active = false;
    };
  }, [preview.isError, preview.errorUpdatedAt]);

  const handleLoggedIn = useCallback(() => {
    // 이전에 로그인했던 사람의 데이터가 남아 있지 않게 비워요
    clearQueryCache();
    setSheetOpen(false);
    setAuth('in');
  }, []);
  const { isKakaoLoading, isAppleLoading, loginWithKakao, loginWithApple } =
    useSocialLogin(handleLoggedIn);

  const goHome = () => router.replace('/');

  if (valid && (auth === 'checking' || (auth === 'in' && !outcome && preview.isPending))) {
    return <LoadingView accessibilityLabel="초대장을 불러오는 중" />;
  }

  const view: InviteView = !valid
    ? 'notFound'
    : auth === 'failed'
      ? 'error'
      : auth === 'out'
        ? 'login'
        : (outcome ??
          (preview.isError
            ? toPreviewErrorView(preview.error)
            : preview.data?.joinable
              ? 'invite'
              : 'unavailable'));

  const teamName = preview.data?.teamName ?? '';
  const copy = getInviteCopy(view, {
    teamName,
    errorMessage:
      auth === 'failed'
        ? AUTH_FAILED_MESSAGE
        : preview.isError
          ? getInviteErrorMessage(preview.error)
          : undefined,
  });

  // 합류하기가 실패했는데 화면을 바꿀 일이 아니면 (서버 오류 등) 버튼 위에 문구로 알려요
  const acceptMessage =
    view === 'invite' && accept.isError && toAcceptErrorView(accept.error) === null
      ? getInviteErrorMessage(accept.error)
      : null;

  const handlePrimary = () => {
    switch (view) {
      case 'invite':
        accept.mutate(
          { teamId, token },
          {
            onSuccess: () => setOutcome('joined'),
            onError: async (error) => {
              if (await switchToLoginIfSignedOut()) return;
              const next = toAcceptErrorView(error);
              if (next) setOutcome(next);
            },
          },
        );
        return;
      case 'joined':
        router.replace('/team');
        return;
      case 'verify':
        // 학교 인증을 마치면 이 초대장으로 돌아오게 기억해둬요
        setOutcome(null);
        setPendingTeamInvite({ teamId, token });
        router.push('/student-verify');
        return;
      case 'login':
        setSheetOpen(true);
        return;
      case 'error':
        if (auth === 'failed') {
          setAuth('checking');
          setAuthAttempt((count) => count + 1);
        } else {
          void preview.refetch();
        }
        return;
      default:
        goHome();
    }
  };

  return (
    <>
      <StatusBar style="dark" />
      <Stack.Screen options={{ gestureEnabled: false }} />
      <TeamInviteScreen
        view={view}
        copy={copy}
        primaryLoading={accept.isPending}
        errorMessage={acceptMessage}
        onPrimary={handlePrimary}
        onSecondary={goHome}
        onClose={view === 'joined' ? () => router.replace('/team') : goHome}
      >
        {view === 'login' ? (
          <LoginSheet
            open={sheetOpen}
            description="로그인하면 초대받은 팀을 바로 볼 수 있어요."
            isKakaoLoading={isKakaoLoading}
            isAppleLoading={isAppleLoading}
            onClose={() => setSheetOpen(false)}
            onKakao={loginWithKakao}
            onApple={loginWithApple}
            bottomInset={insets.bottom}
          />
        ) : null}
      </TeamInviteScreen>
    </>
  );
}
