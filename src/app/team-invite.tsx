import { router, Stack, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { addAuthExpiredHandler } from '@/api/client';
import { getMyProfile, profileKeys } from '@/api/profile';
import { clearQueryCache, queryClient } from '@/api/queryClient';
import { useAcceptTeamInvite, useTeamInvitePreview } from '@/api/team';
import { getAccessToken, restoreAuthSession } from '@/auth';
import { LoadingView } from '@/components/ui';
import { LoginSheet, useSocialLogin } from '@/screens/onboarding';
import { clearRecentSearches } from '@/screens/search/recentSearches';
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
  // 로그인하지 않은 채 화면을 떠나면 (닫기 등) 다시 기억해서, 나중에 로그인하면 이 초대장으로 돌아와요
  useEffect(() => {
    setPendingTeamInvite(null);
    return () => {
      if (!valid) return;
      void getAccessToken().then((accessToken) =>
        setPendingTeamInvite(accessToken ? null : { teamId, token }),
      );
    };
  }, [teamId, token, valid]);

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

  // 이 화면이 떠 있는 동안 로그인이 만료되면 온보딩으로 보내지 않고, 이 자리에서 로그인 모습으로 바꿔요
  // (아래에 깔린 로그인 보호 화면의 처리보다 이 화면 것이 먼저 불려요)
  const { reset: resetAccept } = accept;
  useEffect(
    () =>
      addAuthExpiredHandler(() => {
        resetAccept();
        setOutcome(null);
        setAuth('out');
      }),
    [resetAccept],
  );

  const handleLoggedIn = useCallback(() => {
    // 이전에 로그인했던 사람의 데이터가 남아 있지 않게 비워요 (최근 검색어도 함께, 실패해도 이어가요)
    clearQueryCache();
    void clearRecentSearches().catch(() => undefined);
    resetAccept();
    setSheetOpen(false);
    setAuth('in');
  }, [resetAccept]);
  const { isKakaoLoading, isAppleLoading, loginWithKakao, loginWithApple } =
    useSocialLogin(handleLoggedIn);

  // 아래에 이미 앱 화면이 깔려 있으면 그 화면으로 돌아가고, 링크로 앱을 처음 열었으면 새로 열어요
  // (replace로 가면 로그인 보호 화면이 하나 더 쌓여요)
  const leaveTo = (href: Href) => {
    if (router.canGoBack()) router.dismissTo(href);
    else router.replace(href);
  };
  const goHome = () => leaveTo('/');
  const goMyTeam = () => leaveTo('/team');

  // 합류한 뒤 내 팀으로 가기 전에, 프로필이 아직 없으면 (처음 가입한 사람) 프로필부터 만들어요
  // 팀원 목록에 이름과 사진이 보여야 해서요. 확인이 실패하면 그냥 내 팀으로 가요
  const [checkingProfile, setCheckingProfile] = useState(false);
  const goMyTeamAfterJoin = async () => {
    if (checkingProfile) return;
    setCheckingProfile(true);
    const hasProfile = await queryClient
      .fetchQuery({ queryKey: profileKeys.me(), queryFn: getMyProfile })
      .then((myProfile) => myProfile.profile !== null)
      .catch(() => true);
    setCheckingProfile(false);
    if (hasProfile) goMyTeam();
    else leaveTo({ pathname: '/profile-create', params: { next: 'team' } });
  };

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
            onError: (error) => {
              const next = toAcceptErrorView(error);
              if (next) setOutcome(next);
            },
          },
        );
        return;
      case 'joined':
        void goMyTeamAfterJoin();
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
        primaryLoading={accept.isPending || checkingProfile}
        errorMessage={acceptMessage}
        onPrimary={handlePrimary}
        onSecondary={goHome}
        onClose={view === 'joined' ? () => void goMyTeamAfterJoin() : goHome}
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
