import { router, useLocalSearchParams, useNavigation, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getUniversityVerified } from '@/api';
import { addAuthExpiredHandler } from '@/api/client';
import { getApiErrorStatus } from '@/api/errors';
import { getMyProfile, profileKeys, useSharedProfile, useSharedProfileTarget } from '@/api/profile';
import { clearQueryCache, queryClient } from '@/api/queryClient';
import { restoreAuthSession } from '@/auth';
import { useToast } from '@/components/ui';
import { useResumeLink } from '@/hooks/useResumeLink';
import { LoginSheet, useSocialLogin } from '@/screens/onboarding';
import { clearRecentSearches } from '@/screens/search/recentSearches';
import {
  isSharedProfileGone,
  SharedProfileScreen,
  type SharedProfileState,
} from '@/screens/shared-profile';
import { setPendingLink } from '@/utils/pendingLink';

type AuthState = 'checking' | 'in' | 'out' | 'failed';

const firstParam = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

// 프로필 공유 링크로 열리는 화면. 로그인 전에도 링크로 들어올 수 있어서 (protected) 밖에 두고, 로그인 여부를 여기서 확인해요
export default function ProfileShareRoute() {
  const params = useLocalSearchParams<{ token?: string | string[] }>();
  const token = firstParam(params.token)?.trim() ?? '';

  // 다른 공유 링크를 열면 이전 링크에서 하던 일이 섞이지 않게 화면을 새로 만들어요
  return <ProfileShareContent key={token} token={token} />;
}

function ProfileShareContent({ token }: { token: string }) {
  const insets = useSafeAreaInsets();
  const [auth, setAuth] = useState<AuthState>('checking');
  const [authAttempt, setAuthAttempt] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  // 이 화면에서 로그인했는지. 그랬다면 아래에 로그인 화면이 깔려 있을 수 있어요
  const [loggedInHere, setLoggedInHere] = useState(false);

  const {
    data: profile,
    error,
    isError,
    refetch,
  } = useSharedProfile(token, { enabled: auth === 'in' });
  const { mutateAsync: getTarget } = useSharedProfileTarget(token);
  const navigation = useNavigation();
  const toast = useToast();
  const [openingProfile, setOpeningProfile] = useState(false);
  const opening = useRef(false);

  // 로그인하지 않은 채 떠나면 기억해서, 나중에 로그인하면 이 카드로 돌아와요
  useResumeLink(token ? { kind: 'profileShare', token } : null);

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

  // 이 화면이 떠 있는 동안 로그인이 만료되면 온보딩으로 보내지 않고, 이 자리에서 로그인 안내로 바꿔요
  useEffect(() => addAuthExpiredHandler(() => setAuth('out')), []);

  const handleLoggedIn = useCallback(() => {
    // 이전에 로그인했던 사람의 데이터가 남아 있지 않게 비워요 (최근 검색어도 함께, 실패해도 이어가요)
    clearQueryCache();
    void clearRecentSearches().catch(() => undefined);
    setLoggedInHere(true);
    setSheetOpen(false);
    setAuth('in');
  }, []);
  const { isKakaoLoading, isAppleLoading, loginWithKakao, loginWithApple } =
    useSocialLogin(handleLoggedIn);

  // 이 화면에서 로그인했으면 아래에 깔린 로그인 화면이 다시 나오지 않게, 쌓인 화면을 모두 닫고 열어요
  // 아니면 아래에 깔린 앱 화면으로 돌아가고, 링크로 앱을 처음 열었으면 새로 열어요
  const leaveTo = (href: Href) => {
    if (loggedInHere) {
      if (router.canDismiss()) router.dismissAll();
      router.replace(href);
    } else if (router.canGoBack()) router.dismissTo(href);
    else router.replace(href);
  };

  const handleClose = () => {
    if (router.canGoBack() && (auth === 'out' || !loggedInHere)) router.back();
    else leaveTo('/');
  };

  // 전체 프로필은 학교 인증까지 해야 볼 수 있어요
  const openProfile = async () => {
    try {
      const { userId } = await getTarget();
      // 내 링크를 내가 열었으면 나에게 제안하는 화면 대신 마이페이지로 가요 (확인에 실패하면 상세로)
      const me = await queryClient
        .fetchQuery({ queryKey: profileKeys.me(), queryFn: getMyProfile, staleTime: 60_000 })
        .catch(() => null);
      if (!navigation.isFocused()) return;
      if (me?.profile?.userId === userId) leaveTo('/my');
      else router.push({ pathname: '/profile/[userId]', params: { userId: String(userId) } });
    } catch (targetError) {
      // 로그인이 만료됐으면 화면이 로그인 안내로 바뀌어서 따로 알리지 않아요
      if (getApiErrorStatus(targetError) === 401) return;
      if (getApiErrorStatus(targetError) === 403) {
        // 403은 보통 학교 인증 전이에요. 이미 인증했으면 인증 화면으로 보내지 않아요
        const verified = await getUniversityVerified().catch(() => null);
        if (!navigation.isFocused()) return;
        if (verified === false) {
          // 학교 인증을 마치면 이 카드로 돌아오게 기억해둬요
          setPendingLink({ kind: 'profileShare', token });
          router.push('/student-verify');
          return;
        }
        toast.show(verified ? '볼 수 없는 프로필이에요' : '프로필을 열지 못했어요');
        return;
      }
      if (isSharedProfileGone(targetError)) {
        toast.show('볼 수 없는 프로필이에요');
        // 그사이 링크가 만료됐을 수 있어서 카드도 다시 확인해요
        void refetch();
        return;
      }
      toast.show('프로필을 열지 못했어요');
    }
  };

  const handlePressProfile = async () => {
    if (opening.current) return;
    opening.current = true;
    setOpeningProfile(true);
    try {
      await openProfile();
    } finally {
      // 예상하지 못한 오류가 나도 버튼이 로딩에 갇히지 않게 항상 풀어요
      opening.current = false;
      setOpeningProfile(false);
    }
  };

  const getState = (): SharedProfileState => {
    if (!token) return { status: 'gone' };
    if (auth === 'checking') return { status: 'loading' };
    if (auth === 'out') return { status: 'login', onPressLogin: () => setSheetOpen(true) };
    if (auth === 'failed') {
      return {
        status: 'error',
        onRetry: () => {
          setAuth('checking');
          setAuthAttempt((count) => count + 1);
        },
      };
    }
    // 만료된 링크는 받아 둔 카드가 있어도 더 보여주지 않아요
    if (isError && isSharedProfileGone(error)) return { status: 'gone' };
    if (profile) return { status: 'ready', profile };
    if (isError) return { status: 'error', onRetry: () => void refetch() };
    return { status: 'loading' };
  };

  return (
    <>
      <StatusBar style="dark" />
      <SharedProfileScreen
        state={getState()}
        openingProfile={openingProfile}
        onPressProfile={() => void handlePressProfile()}
        onClose={handleClose}
        toast={toast.props}
      >
        {token && auth === 'out' ? (
          <LoginSheet
            open={sheetOpen}
            description="로그인하면 공유받은 프로필을 바로 볼 수 있어요."
            isKakaoLoading={isKakaoLoading}
            isAppleLoading={isAppleLoading}
            onClose={() => setSheetOpen(false)}
            onKakao={loginWithKakao}
            onApple={loginWithApple}
            bottomInset={insets.bottom}
          />
        ) : null}
      </SharedProfileScreen>
    </>
  );
}
