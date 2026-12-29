import { useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Share } from 'react-native';

import { useCompetitionSchedules } from '@/api';
import { getApiErrorMessage, getApiErrorStatus } from '@/api/errors';
import { useAllProfileRoles, useMyProfile } from '@/api/profile';
import {
  teamKeys,
  useCancelApplication,
  useCreateTeamInviteLink,
  useDecideApplication,
  useMyApplications,
  useMyTeams,
  useRevokeTeamInviteLink,
  useTeamApplications,
  useTeamDetail,
  useTeamInviteLinks,
  useTeamMembers,
  type MyTeamApplication,
} from '@/api/team';
import { ErrorView, LoadingView } from '@/components/ui';
import { toRoleLookup, type RoleLookup } from '@/screens/contest-detail';
import {
  formatExpiresIn,
  InviteLinkSection,
  isCompetitionOver,
  MyTeamDetail,
  MyTeamScreen,
  toApplicants,
  toApplicationCard,
  toMembers,
  toMyTeamCompetitionIds,
  toMyTeamList,
  type InviteLinkItem,
  type InviteRoleOption,
  type Team,
} from '@/screens/myteam';

const EMPTY_ROLES = { DEVELOPMENT: [], DESIGN: [], PLANNING: [], MARKETING: [] };

const FORBIDDEN = 403;
const NOT_FOUND = 404;
const CONFLICT = 409;

function getDecisionErrorMessage(error: unknown) {
  if (getApiErrorStatus(error) === NOT_FOUND) return '이미 처리됐거나 취소된 지원이에요.';
  if (getApiErrorStatus(error) === CONFLICT) {
    return '정원이 찼거나 이미 다른 팀에 참여 중인 사용자예요.';
  }
  return getApiErrorMessage(error);
}

function getInviteLinkErrorMessage(error: unknown) {
  if (getApiErrorStatus(error) === FORBIDDEN) return '학교 인증을 해야 초대 링크를 만들 수 있어요.';
  if (getApiErrorStatus(error) === CONFLICT) {
    return '모집이 마감됐거나 더 이상 링크를 만들 수 없어요.';
  }
  return getApiErrorMessage(error) ?? '잠시 후 다시 시도해주세요.';
}

export default function TeamScreen() {
  const myTeams = useMyTeams();
  const myApplications = useMyApplications();
  const roles = useAllProfileRoles();
  const myProfile = useMyProfile();
  const roleLookup = useMemo(() => toRoleLookup(roles.data ?? EMPTY_ROLES), [roles.data]);
  const waitingRoles = !roles.data && !roles.isError;

  const [now] = useState(() => Date.now());
  // 접수가 끝난 공모전의 팀은 숨겨요. 내 팀 목록에는 마감일이 없어서 공모전마다 따로 받아요.
  const competitionIds = useMemo(
    () =>
      myTeams.data && myApplications.data
        ? toMyTeamCompetitionIds(myTeams.data, myApplications.data)
        : [],
    [myTeams.data, myApplications.data],
  );
  const competitionSchedules = useCompetitionSchedules(competitionIds);
  const { schedules, settled: schedulesSettled } = competitionSchedules;

  const teams = useMemo(() => {
    if (!myTeams.data || !myApplications.data || !schedulesSettled) return null;
    const overIds = new Set(
      competitionIds.filter((id) => isCompetitionOver(schedules.get(id), now)),
    );
    return toMyTeamList(myTeams.data, myApplications.data, overIds);
  }, [myTeams.data, myApplications.data, schedulesSettled, competitionIds, schedules, now]);

  if (!teams || waitingRoles) {
    if (!myTeams.isError && !myApplications.isError) {
      return <LoadingView accessibilityLabel="내 팀 불러오는 중" />;
    }
    return (
      <ErrorView
        title="내 팀을 불러오지 못했어요"
        onRetry={() => {
          if (myTeams.isError) void myTeams.refetch();
          if (myApplications.isError) void myApplications.refetch();
        }}
        retryAccessibilityLabel="내 팀 다시 불러오기"
      />
    );
  }

  const profile = myProfile.data?.profile ?? null;

  return (
    <MyTeamScreen
      teams={teams}
      onBrowseContests={() => router.navigate('/contest')}
      renderDetail={(team, showToast) => (
        <SelectedTeamDetail
          key={team.id}
          team={team}
          roles={roleLookup}
          myUserId={profile?.userId ?? null}
          myNickname={profile?.nickname ?? '나'}
          myApplications={myApplications.data ?? []}
          showToast={showToast}
        />
      )}
    />
  );
}

function SelectedTeamDetail({
  team,
  roles,
  myUserId,
  myNickname,
  myApplications,
  showToast,
}: {
  team: Team;
  roles: RoleLookup;
  myUserId: number | null;
  myNickname: string;
  myApplications: MyTeamApplication[];
  showToast: (message: string) => void;
}) {
  const queryClient = useQueryClient();
  const { teamId } = team;
  const leader = team.kind === 'leader';
  const joined = leader || team.kind === 'member';

  const applications = useTeamApplications(teamId, { enabled: leader });
  const members = useTeamMembers(teamId, { enabled: joined });
  const detail = useTeamDetail(teamId, { enabled: leader });
  const inviteLinks = useTeamInviteLinks(teamId, { enabled: leader });

  const { mutateAsync: cancelApplication } = useCancelApplication();
  const { mutateAsync: decideApplication } = useDecideApplication();
  const { mutateAsync: createInviteLink } = useCreateTeamInviteLink();
  const { mutateAsync: revokeInviteLink } = useRevokeTeamInviteLink();

  const [createdUrls, setCreatedUrls] = useState<Record<number, string>>({});
  const [creatingRoleCode, setCreatingRoleCode] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<number | null>(null);
  const [now] = useState(() => Date.now());

  const myApplication = myApplications.find(
    (application) => application.applicationId === team.applicationId,
  );

  const loading =
    (leader && applications.isPending && !applications.isError) ||
    (joined && members.isPending && !members.isError);
  const failed = (leader && applications.isError) || (joined && members.isError);

  const copyLink = async (url: string) => {
    try {
      await Clipboard.setStringAsync(url);
      showToast('초대 링크를 복사했어요');
    } catch {
      showToast('링크를 복사하지 못했어요. 잠시 후 다시 시도해주세요.');
    }
  };

  const createLink = async (roleCode: string) => {
    if (creatingRoleCode) return;
    setCreatingRoleCode(roleCode);
    try {
      const link = await createInviteLink({ teamId, roleCode });
      setCreatedUrls((current) => ({ ...current, [link.inviteLinkId]: link.inviteUrl }));
      await copyLink(link.inviteUrl);
    } catch (error) {
      showToast(getInviteLinkErrorMessage(error));
    } finally {
      setCreatingRoleCode(null);
    }
  };

  const revokeLink = async (inviteLinkId: number) => {
    if (revokingId !== null) return;
    setRevokingId(inviteLinkId);
    try {
      await revokeInviteLink({ teamId, inviteLinkId });
      showToast('초대 링크를 폐기했어요');
    } catch (error) {
      showToast(getInviteLinkErrorMessage(error));
    } finally {
      setRevokingId(null);
    }
  };

  const inviteOptions: InviteRoleOption[] = (detail.data?.recruitments ?? []).flatMap(
    ({ roleCode, requiredCount, filledCount }) => {
      const remaining = requiredCount - filledCount;
      if (remaining <= 0) return [];
      const known = roles.get(roleCode);
      return [{ roleCode, label: known?.name ?? roleCode, role: known?.role ?? 'dev', remaining }];
    },
  );
  const inviteItems: InviteLinkItem[] = (inviteLinks.data ?? [])
    .filter((link) => new Date(link.expiresAt).getTime() > now)
    .map((link) => {
      const known = roles.get(link.roleCode);
      return {
        id: link.inviteLinkId,
        label: known?.name ?? link.roleCode,
        role: known?.role ?? 'dev',
        expiresIn: formatExpiresIn(link.expiresAt, now),
        url: createdUrls[link.inviteLinkId],
      };
    });

  const inviteSection = !leader ? null : detail.data && inviteLinks.data ? (
    <InviteLinkSection
      recruiting={team.recruiting && detail.data.status === 'RECRUITING'}
      options={inviteOptions}
      links={inviteItems}
      creatingRoleCode={creatingRoleCode}
      revokingId={revokingId}
      onCreate={createLink}
      onCopy={copyLink}
      onShare={(url) => {
        void Share.share({ message: url }).catch(() => undefined);
      }}
      onRevoke={revokeLink}
    />
  ) : detail.isError || inviteLinks.isError ? (
    <ErrorView
      variant="section"
      title="초대 링크를 불러오지 못했어요"
      onRetry={() => {
        if (detail.isError) void detail.refetch();
        if (inviteLinks.isError) void inviteLinks.refetch();
      }}
      retryAccessibilityLabel="초대 링크 다시 불러오기"
    />
  ) : (
    <LoadingView variant="section" accessibilityLabel="초대 링크 불러오는 중" />
  );

  return (
    <MyTeamDetail
      team={team}
      status={loading ? 'loading' : failed ? 'error' : 'ready'}
      onRetry={() => {
        if (applications.isError) void applications.refetch();
        if (members.isError) void members.refetch();
      }}
      application={myApplication ? toApplicationCard(myApplication, myNickname, roles) : undefined}
      applicants={applications.data ? toApplicants(applications.data, roles, now) : []}
      members={members.data ? toMembers(members.data, myUserId) : []}
      inviteSection={inviteSection}
      onOpenTeam={() => router.push({ pathname: '/team/[id]', params: { id: team.id } })}
      onCancelApplication={async () => {
        if (team.applicationId === undefined) return;
        await cancelApplication({ teamId, applicationId: team.applicationId });
      }}
      onDecide={async (applicant, decision) => {
        await decideApplication({
          teamId,
          applicationId: applicant.applicationId,
          roleCode: applicant.roleCode,
          decision: decision === 'accepted' ? 'approve' : 'reject',
        });
      }}
      onApplicantsClose={() => {
        void queryClient.invalidateQueries({ queryKey: teamKeys.applications(teamId) });
      }}
      getErrorMessage={getDecisionErrorMessage}
      showToast={showToast}
    />
  );
}
