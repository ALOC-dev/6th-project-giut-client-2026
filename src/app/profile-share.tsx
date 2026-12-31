import { router, useLocalSearchParams, useNavigation, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';

import { getUniversityVerified } from '@/api';
import { getApiErrorStatus } from '@/api/errors';
import { getMyProfile, profileKeys, useSharedProfile, useSharedProfileTarget } from '@/api/profile';
import { queryClient } from '@/api/queryClient';
import { useToast } from '@/components/ui';
import {
  isSharedProfileGone,
  SharedProfileScreen,
  type SharedProfileState,
} from '@/screens/shared-profile';

const firstParam = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

// 아래에 앱 화면이 깔려 있으면 그 화면으로 돌아가고, 링크로 앱을 처음 열었으면 새로 열어요
const leaveTo = (href: Href) =>
  router.canGoBack() ? router.dismissTo(href) : router.replace(href);

// 프로필 공유 링크로 열리는 화면. 로그인 전에도 링크로 들어올 수 있어서 (protected) 밖에 둬요
export default function ProfileShareRoute() {
  const params = useLocalSearchParams<{ token?: string | string[] }>();
  const token = firstParam(params.token)?.trim() ?? '';

  // 다른 공유 링크를 열면 이전 링크에서 하던 일이 섞이지 않게 화면을 새로 만들어요
  return <ProfileShareContent key={token} token={token} />;
}

function ProfileShareContent({ token }: { token: string }) {
  const { data: profile, error, isError, refetch } = useSharedProfile(token);
  const { mutateAsync: getTarget } = useSharedProfileTarget(token);
  const navigation = useNavigation();
  const toast = useToast();
  const [openingProfile, setOpeningProfile] = useState(false);
  const opening = useRef(false);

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
      if (getApiErrorStatus(targetError) === 403) {
        // 403은 보통 학교 인증 전이에요. 이미 인증했으면 인증 화면으로 보내지 않아요
        const verified = await getUniversityVerified().catch(() => null);
        if (!navigation.isFocused()) return;
        if (verified === false) {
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
    await openProfile();
    opening.current = false;
    setOpeningProfile(false);
  };

  const getState = (): SharedProfileState => {
    // 만료된 링크는 받아 둔 카드가 있어도 더 보여주지 않아요
    if (!token || (isError && isSharedProfileGone(error))) return { status: 'gone' };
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
        onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        toast={toast.props}
      />
    </>
  );
}
