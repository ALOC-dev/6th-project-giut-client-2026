import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { competitionKeys, useCompetitionSchedules } from '@/api';
import { createPersonalChatRoom } from '@/api/chatApi';
import { getApiErrorStatus } from '@/api/errors';
import { useAllProfileRoles, useMyProfile } from '@/api/profile';
import {
  useCloseTeam,
  useDecideInvitation,
  useLeaveTeam,
  useMyApplications,
  useMyInvitations,
  useSetTeamScrap,
  useTeamDetail,
  useTeamMembers,
} from '@/api/team';
import { useToast } from '@/components/ui';
import { toChatField } from '@/screens/chat';
import { toRecruitingTeam, toRoleLookup } from '@/screens/contest-detail';
import { hasPendingApplication } from '@/screens/team-apply';
import {
  TeamBottomBar,
  TeamDetailErrorScreen,
  TeamDetailLoadingScreen,
  TeamDetailScreen,
  TeamNotFoundScreen,
  type TeamBottomBarProps,
} from '@/screens/teams';

// 없는 팀, 잘못된 ID, 삭제된 공모전의 팀에 팀원이 아닌 사람이 들어온 경우예요
const NOT_FOUND_STATUSES = new Set([400, 404]);
// 이미 처리됐거나 팀 상태가 바뀌어서 서버가 제안 답을 받지 않은 경우예요
const OUTDATED_STATUSES = new Set([404, 409]);
const EMPTY_ROLES = { DEVELOPMENT: [], DESIGN: [], PLANNING: [], MARKETING: [] };

export default function TeamDetailRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const teamId = id && /^\d+$/.test(id) ? Number(id) : 0;

  if (teamId <= 0) return <TeamNotFoundScreen />;
  return <TeamDetailContent key={teamId} teamId={teamId} />;
}

function TeamDetailContent({ teamId }: { teamId: number }) {
  const queryClient = useQueryClient();
  const detail = useTeamDetail(teamId);
  const members = useTeamMembers(teamId);
  // 이미 지원한 팀이면 지원하기 버튼을 막아요. 목록을 받기 전이나 못 받으면 막지 않아요
  const myApplications = useMyApplications();
  // 역할 이름을 못 받아도 팀은 보여줘요 (역할 코드가 그대로 보여요)
  const roles = useAllProfileRoles();
  const roleLookup = useMemo(() => toRoleLookup(roles.data ?? EMPTY_ROLES), [roles.data]);
  const waitingRoles = !roles.data && !roles.isError;
  // 팀장인지, 팀원인지에 따라 아래 버튼이 달라져서 내 정보를 받을 때까지 기다려요 (못 받으면 다른 사람으로 봐요)
  const myProfile = useMyProfile();
  const myUserId = myProfile.data?.profile?.userId ?? null;
  const { show: showToast, props: toastProps } = useToast();
  const closeTeam = useCloseTeam();
  const leaveTeam = useLeaveTeam();
  const { mutateAsync: setTeamScrap } = useSetTeamScrap();
  const scrapPendingRef = useRef(false);
  // 채팅방을 기다리는 사이 화면을 떠났으면, 다른 화면에서 갑자기 이동하지 않게 멈춰요
  const navigation = useNavigation();
  const inquiryPendingRef = useRef(false);
  const [inquiring, setInquiring] = useState(false);

  // 팀장도 팀원도 아니면, 이 팀이 나에게 보낸 대기 중인 합류 제안이 있는지 봐요
  const isLeader = myUserId !== null && detail.data?.leaderUserId === myUserId;
  const isMember =
    members.data?.some(({ userId, status }) => userId === myUserId && status === 'ACTIVE') ?? false;
  const checkInvitation =
    !!detail.data && !!members.data && !myProfile.isPending && !isLeader && !isMember;
  const invitations = useMyInvitations({ enabled: checkInvitation });
  const decideInvitation = useDecideInvitation();
  const [deciding, setDeciding] = useState<'accept' | 'reject' | null>(null);
  // 답한 뒤 목록과 팀원을 다시 받는 동안에도 결과대로 보이게 해요
  const [answered, setAnswered] = useState<'accept' | 'reject' | null>(null);
  const invitation =
    checkInvitation && answered === null
      ? invitations.data?.find((item) => item.teamId === teamId && item.status === 'PENDING')
      : undefined;

  // 공모전 제목과 접수 마감일. 공모전 상세 API라서 부를 때마다 조회수가 올라가니 5분 동안은 다시 받지 않아요
  const competitionId = detail.data?.competitionId;
  const competitionIds = useMemo(() => (competitionId ? [competitionId] : []), [competitionId]);
  const { schedules, settled } = useCompetitionSchedules(competitionIds);
  const schedule = competitionId ? schedules.get(competitionId) : undefined;

  const team = useMemo(() => {
    if (!detail.data || !members.data || !schedule || waitingRoles) return null;
    return toRecruitingTeam(
      { summary: detail.data, detail: detail.data },
      {
        id: String(detail.data.competitionId),
        deadline: schedule.found ? schedule.deadline : null,
      },
      roleLookup,
      myUserId,
      members.data,
    );
  }, [detail.data, members.data, schedule, waitingRoles, roleLookup, myUserId]);

  if (
    NOT_FOUND_STATUSES.has(getApiErrorStatus(detail.error) ?? 0) ||
    NOT_FOUND_STATUSES.has(getApiErrorStatus(members.error) ?? 0)
  ) {
    return <TeamNotFoundScreen />;
  }

  // 공모전 정보는 404가 아닌 이유로 실패하면 schedules에 들어오지 않아요
  const scheduleFailed = competitionId !== undefined && settled && !schedule;
  if (detail.isError || members.isError || scheduleFailed) {
    const retry = () => {
      if (detail.isError) void detail.refetch();
      if (members.isError) void members.refetch();
      if (scheduleFailed) {
        void queryClient.invalidateQueries({ queryKey: competitionKeys.schedule(competitionId) });
      }
    };
    return <TeamDetailErrorScreen onRetry={retry} />;
  }

  // 받은 제안 목록을 못 받으면 제안이 없는 것으로 보고 팀을 보여줘요
  const waitingInvitations = checkInvitation && invitations.isPending;
  if (!team || !schedule || myProfile.isPending || waitingInvitations) {
    return <TeamDetailLoadingScreen />;
  }

  // 누르자마자 저장 모양이 바뀌고 (공모전 상세의 팀 카드도 함께), 실패하면 되돌려요
  // 요청이 끝나기 전에 다시 누르면 무시해요
  const handleBookmark = () => {
    if (scrapPendingRef.current) return;
    scrapPendingRef.current = true;
    const next = !team.bookmarked;
    setTeamScrap({ competitionId: Number(team.contestId), teamId, scrapped: next })
      .catch(() => showToast(next ? '팀을 저장하지 못했어요.' : '팀 저장을 해제하지 못했어요.'))
      .finally(() => {
        scrapPendingRef.current = false;
      });
  };

  const handleClose = () => {
    if (closeTeam.isPending) return;
    Alert.alert('모집을 마감할까요?', '마감하면 다시 모집할 수 없고, 새 지원도 받을 수 없어요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '마감하기',
        style: 'destructive',
        onPress: () =>
          closeTeam.mutate(teamId, {
            onSuccess: () => showToast('모집을 마감했어요.'),
            onError: () => showToast('모집을 마감하지 못했어요.'),
          }),
      },
    ]);
  };

  // 탈퇴하면 이 팀은 내 팀이 아니어서 이전 화면(주로 내 팀)으로 돌아가요
  const handleLeave = () => {
    if (leaveTeam.isPending) return;
    Alert.alert('팀에서 탈퇴할까요?', '탈퇴하면 이 팀의 팀원 목록에서 빠져요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '탈퇴하기',
        style: 'destructive',
        onPress: () =>
          leaveTeam.mutate(teamId, {
            onSuccess: () => {
              if (router.canGoBack()) router.back();
              else router.replace('/team');
            },
            onError: () => showToast('팀에서 탈퇴하지 못했어요.'),
          }),
      },
    ]);
  };

  // 제안에 답해요. 확인 창 없이 바로 보내요
  // 수락하면 팀원 버튼으로, 거절하면 일반 버튼으로 바로 바뀌어요
  const handleDecide = (decision: 'accept' | 'reject') => {
    if (!invitation || deciding) return;
    setDeciding(decision);
    decideInvitation.mutate(
      { teamId, invitationId: invitation.applicationId, decision },
      {
        onSuccess: () => {
          setAnswered(decision);
          showToast(decision === 'accept' ? '팀에 합류했어요.' : '제안을 거절했어요.');
        },
        onError: (error) => {
          if (OUTDATED_STATUSES.has(getApiErrorStatus(error) ?? 0)) {
            // 받은 제안 목록은 useDecideInvitation이 다시 받아요. 팀원이 바뀌었을 수 있어서 팀도 다시 받아요
            showToast('더 이상 처리할 수 없는 제안이에요.');
            void detail.refetch();
            void members.refetch();
            return;
          }
          showToast(
            decision === 'accept' ? '제안을 수락하지 못했어요.' : '제안을 거절하지 못했어요.',
          );
        },
        onSettled: () => setDeciding(null),
      },
    );
  };

  // 팀장과의 개인 채팅방을 열어요. 이미 있는 방이면 서버가 같은 방을 줘서 대화가 이어져요
  const handleInquiry = async () => {
    if (!detail.data || inquiryPendingRef.current) return;
    inquiryPendingRef.current = true;
    setInquiring(true);
    try {
      const room = await createPersonalChatRoom(detail.data.leaderUserId);
      if (!navigation.isFocused()) return;
      // 팀장 정보를 못 찾으면 이름 없이 열어요. 채팅방이 상대 프로필을 직접 받아요
      const leader = team.members.find((member) => member.isLeader);
      router.push({
        pathname: '/chat/[id]',
        params: {
          id: String(room.chatRoomId),
          userId: String(detail.data.leaderUserId),
          ...(leader && { name: leader.name, field: toChatField(leader.role) }),
        },
      });
    } catch {
      showToast('채팅방을 열지 못했어요.');
    } finally {
      inquiryPendingRef.current = false;
      setInquiring(false);
    }
  };
  const viewer: TeamBottomBarProps['viewer'] = isLeader
    ? 'leader'
    : isMember || answered === 'accept'
      ? 'member'
      : invitation
        ? 'invited'
        : 'other';
  const bottomBar =
    viewer === 'leader' ? (
      <TeamBottomBar
        viewer="leader"
        closed={team.closed}
        closing={closeTeam.isPending}
        onPressClose={handleClose}
        onPressEdit={() =>
          router.push({ pathname: '/team/[id]/edit', params: { id: String(teamId) } })
        }
      />
    ) : viewer === 'invited' ? (
      <TeamBottomBar
        viewer="invited"
        deciding={deciding}
        inquiring={inquiring}
        onPressInquiry={() => void handleInquiry()}
        onPressReject={() => handleDecide('reject')}
        onPressAccept={() => handleDecide('accept')}
      />
    ) : viewer === 'member' ? (
      <TeamBottomBar
        viewer="member"
        leaving={leaveTeam.isPending}
        inquiring={inquiring}
        onPressInquiry={() => void handleInquiry()}
        onPressLeave={handleLeave}
      />
    ) : (
      <TeamBottomBar
        viewer="other"
        closed={team.closed}
        inquiring={inquiring}
        applied={hasPendingApplication(myApplications.data ?? [], teamId)}
        onPressInquiry={() => void handleInquiry()}
        onPressApply={() =>
          router.push({ pathname: '/team/[id]/apply', params: { id: String(teamId) } })
        }
      />
    );

  return (
    <TeamDetailScreen
      team={team}
      contestTitle={schedule.found ? schedule.title : undefined}
      contestDeleted={!schedule.found}
      onPressContest={() =>
        router.push({ pathname: '/contest/[id]', params: { id: team.contestId } })
      }
      onPressBookmark={handleBookmark}
      toast={toastProps}
      bottomBar={bottomBar}
      invitation={
        invitation && viewer === 'invited'
          ? {
              roleName: roleLookup.get(invitation.roleCode)?.name ?? invitation.roleCode,
              message: invitation.message,
            }
          : undefined
      }
    />
  );
}
