import { useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Share } from 'react-native';

import {
  teamKeys,
  useCancelApplication,
  useCreateTeamInviteLink,
  useDecideApplication,
  useRevokeTeamInviteLink,
  useTeamApplications,
  useTeamDetail,
  useTeamInviteLinks,
  useTeamMembers,
  type MyTeamApplication,
} from '@/api/team';
import { ErrorView, LoadingView } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import type { RoleLookup } from '@/screens/contest-detail/recruitingTeam';

import { InviteLinkSection, type InviteLinkItem, type InviteRoleOption } from './InviteLinkSection';
import { MyTeamDetail } from './MyTeamDetail';
import { formatExpiresIn, toApplicants, toApplicationCard, toMembers } from './myTeamModel';
import { getDecisionErrorMessage, getInviteLinkErrorMessage } from './teamErrorMessages';
import type { Team } from './types';

export type SelectedTeamDetailProps = {
  team: Team;
  roles: RoleLookup;
  myUserId: number | null;
  myNickname: string;
  myApplications: MyTeamApplication[];
  showToast: (message: string) => void;
  onOpenTeam: (teamId: string) => void;
};

/** 내 팀 화면에서 고른 팀의 상세. 팀 종류에 맞는 지원서, 팀원, 초대 링크를 불러와요. */
export function SelectedTeamDetail({
  team,
  roles,
  myUserId,
  myNickname,
  myApplications,
  showToast,
  onOpenTeam,
}: SelectedTeamDetailProps) {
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
  // 1분마다 다시 그려서 만료된 초대 링크를 빼고 남은 시간·지원 시각 글자를 맞춰요
  const now = useNow().getTime();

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
      onOpenTeam={() => onOpenTeam(team.id)}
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
