import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';

import { useAllProfileRoles } from '@/api/profile';
import { useAcceptTeamInvite, useTeamInvitePreview } from '@/api/team';
import { LoadingView } from '@/components/ui';
import { toRoleLookup } from '@/screens/contest-detail';
import {
  formatInviteExpiry,
  getInviteAcceptErrorMessage,
  TeamInviteScreen,
  TeamInviteUnavailableView,
  toInvitePreviewUnavailable,
} from '@/screens/team-invite';
import { setPendingTeamInvite } from '@/utils/teamInviteLink';

const firstParam = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

export default function TeamInviteRoute() {
  const params = useLocalSearchParams<{ teamId?: string | string[]; token?: string | string[] }>();
  const teamId = Number(firstParam(params.teamId));
  const token = firstParam(params.token)?.trim() ?? '';
  const valid = Number.isSafeInteger(teamId) && teamId > 0 && token.length > 0;

  const preview = useTeamInvitePreview(teamId, token, { enabled: valid });
  const roles = useAllProfileRoles({ enabled: valid });
  const accept = useAcceptTeamInvite();
  const [now] = useState(() => Date.now());

  // 화면까지 왔으면 로그인 후 이어가기용으로 기억해둔 초대는 비워요
  useEffect(() => {
    setPendingTeamInvite(null);
  }, []);

  const roleLabel = useMemo(() => {
    if (!preview.data) return '';
    const lookup = roles.data ? toRoleLookup(roles.data) : null;
    return lookup?.get(preview.data.roleCode)?.name ?? preview.data.roleCode;
  }, [preview.data, roles.data]);

  const goHome = () => router.replace('/');

  if (!valid) {
    return (
      <>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <TeamInviteUnavailableView
          title="초대 링크가 올바르지 않아요"
          body="받은 링크를 다시 확인하거나, 팀장에게 새 링크를 받아주세요."
          actionLabel="홈으로 가기"
          onAction={goHome}
        />
      </>
    );
  }

  if (preview.isPending) return <LoadingView accessibilityLabel="초대 정보를 불러오는 중" />;

  if (preview.isError) {
    const unavailable = toInvitePreviewUnavailable(preview.error);
    const action = {
      verify: { label: '학교 인증하기', run: () => router.push('/student-verify') },
      retry: { label: '다시 시도하기', run: () => void preview.refetch() },
      home: { label: '홈으로 가기', run: goHome },
    }[unavailable.action];

    return (
      <>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <TeamInviteUnavailableView
          title={unavailable.title}
          body={unavailable.body}
          actionLabel={action.label}
          onAction={action.run}
          secondaryLabel={unavailable.action === 'home' ? undefined : '홈으로 가기'}
          onSecondary={goHome}
        />
      </>
    );
  }

  const { teamName, expiresAt, joinable } = preview.data;

  return (
    <>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <TeamInviteScreen
        teamName={teamName}
        roleLabel={roleLabel}
        expiryText={formatInviteExpiry(expiresAt, now)}
        joinable={joinable}
        accepting={accept.isPending}
        errorMessage={accept.isError ? getInviteAcceptErrorMessage(accept.error) : null}
        onLater={goHome}
        onAccept={() =>
          accept.mutate(
            { teamId, token },
            {
              onSuccess: () => {
                router.replace('/team');
                Alert.alert('팀에 합류했어요', `${teamName} 팀에서 함께해요.`);
              },
            },
          )
        }
      />
    </>
  );
}
