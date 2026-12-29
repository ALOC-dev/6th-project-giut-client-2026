import { router, Stack, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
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

// 지금 떠 있는 초대 화면 번호. 다른 초대 링크로 화면이 바뀌면 늘어나요
// 이전 초대 화면이 닫히면서 늦게 끝난 '초대 기억하기'가 새 초대를 덮어쓰지 않게 막아요
let latestInviteScreen = 0;

export default function TeamInviteRoute() {
  const params = useLocalSearchParams<{ teamId?: string | string[]; token?: string | string[] }>();
  const teamId = Number(firstParam(params.teamId));
  const token = firstParam(params.token)?.trim() ?? '';

  // 초대 화면이 떠 있는 채로 다른 초대 링크를 열면, 이전 초대의 합류 결과가 남지 않게 화면을 새로 만들어요
  return <TeamInviteContent key={`${teamId}:${token}`} teamId={teamId} token={token} />;
}

function TeamInviteContent({ teamId, token }: { teamId: number; token: string }) {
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
    latestInviteScreen += 1;
    const screen = latestInviteScreen;
    setPendingTeamInvite(null);
    return () => {
      if (!valid) return;
      void getAccessToken().then((accessToken) => {
        // 그사이 새 초대 화면이 열렸으면 그 초대가 우선이에요
        if (screen !== latestInviteScreen) return;
        setPendingTeamInvite(accessToken ? null : { teamId, token });
      });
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
  // 합류한 뒤 프로필을 확인하는 중인지와, 지금 진행 중인 확인의 번호
  // 확인이 끝나기 전에 화면이 닫히거나 로그인이 만료되면 번호를 바꿔서, 끝난 확인이 화면을 옮기지 않게 해요
  const [checkingProfile, setCheckingProfile] = useState(false);
  const profileCheck = useRef(0);
  useEffect(
    () => () => {
      profileCheck.current += 1;
    },
    [],
  );
  useEffect(
    () =>
      addAuthExpiredHandler(() => {
        profileCheck.current += 1;
        setCheckingProfile(false);
        resetAccept();
        setOutcome(null);
        setAuth('out');
      }),
    [resetAccept],
  );

  // 이 화면에서 로그인했는지. 그랬다면 아래에 로그인 화면이 깔려 있을 수 있어요
  const [loggedInHere, setLoggedInHere] = useState(false);
  const handleLoggedIn = useCallback(() => {
    setLoggedInHere(true);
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
  // 이 화면에서 로그인했으면 아래에 로그인 화면이 깔려 있을 수 있어요. 그 위로 가면 뒤로 가기로
  // 로그인 화면이 나와서, 쌓인 화면을 모두 닫고 맨 아래 자리를 바꿔요 (온보딩 로그인과 같아요)
  // 로그인하지 않은 채 나가면 아래 화면(로그인 화면 등)으로 그냥 돌아가요. 홈은 로그인해야 열려서
  // 그 자리에 홈을 열면 다시 로그인 화면으로 보내지며 같은 화면이 하나 더 쌓여요
  const leaveTo = (href: Href) => {
    if (auth === 'out' && router.canGoBack()) router.back();
    else if (loggedInHere) {
      if (router.canDismiss()) router.dismissAll();
      router.replace(href);
    } else if (router.canGoBack()) router.dismissTo(href);
    else router.replace(href);
  };
  const goHome = () => leaveTo('/');
  const goMyTeam = () => leaveTo('/team');

  // 합류한 뒤 내 팀으로 가기 전에, 프로필이 아직 없으면 (처음 가입한 사람) 프로필부터 만들어요
  // 팀원 목록에 이름과 사진이 보여야 해서요. 확인이 실패하면 그냥 내 팀으로 가요
  const goMyTeamAfterJoin = async () => {
    if (checkingProfile) return;
    setCheckingProfile(true);
    profileCheck.current += 1;
    const check = profileCheck.current;
    const hasProfile = await queryClient
      .fetchQuery({ queryKey: profileKeys.me(), queryFn: getMyProfile })
      .then((myProfile) => myProfile.profile !== null)
      .catch(() => true);
    // 그사이 화면이 닫혔거나 로그인이 만료됐으면 여기서 멈춰요
    if (check !== profileCheck.current) return;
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
