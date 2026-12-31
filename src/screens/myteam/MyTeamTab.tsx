import { useMemo, useState } from 'react';

import { useCompetitionSchedules } from '@/api';
import { useAllProfileRoles, useMyProfile } from '@/api/profile';
import { useMyApplications, useMyTeams } from '@/api/team';
import { ErrorView, LoadingView } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { toRoleLookup } from '@/screens/contest-detail/recruitingTeam';

import { MyTeamScreen } from './MyTeamScreen';
import { isCompetitionOver, toMyTeamCompetitionIds, toMyTeamList } from './myTeamModel';
import { SelectedTeamDetail } from './SelectedTeamDetail';

const EMPTY_ROLES = { DEVELOPMENT: [], DESIGN: [], PLANNING: [], MARKETING: [] };

export type MyTeamTabProps = {
  onBrowseContests: () => void;
  onOpenTeam: (teamId: string) => void;
  focusTeamId?: string; // 이 팀을 열어요 (알림에서 들어올 때)
  focusKey?: string; // 바뀔 때마다 focusTeamId를 다시 열어요
};

/** 내 팀 탭. 내 팀과 지원 목록을 불러와 접수가 끝난 공모전의 팀을 빼고 보여줘요. */
export function MyTeamTab({ onBrowseContests, onOpenTeam, focusTeamId, focusKey }: MyTeamTabProps) {
  const myTeams = useMyTeams();
  const myApplications = useMyApplications();
  const roles = useAllProfileRoles();
  const myProfile = useMyProfile();
  const roleLookup = useMemo(() => toRoleLookup(roles.data ?? EMPTY_ROLES), [roles.data]);
  const waitingRoles = !roles.data && !roles.isError;

  // 탭은 다른 탭으로 가도 꺼지지 않아서, 1분마다와 앱으로 돌아올 때 마감 여부를 다시 봐요
  const now = useNow().getTime();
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
  // 마감일은 처음 한 번만 기다려요. 그 뒤에 공모전이 새로 생겨도 화면을 로딩으로 바꾸지 않고,
  // 마감일을 받는 대로 지난 팀만 빼요. (보던 팀 상세나 열린 창이 닫히지 않게)
  const [schedulesReady, setSchedulesReady] = useState(false);
  // 내 팀 목록을 받기 전에는 공모전이 0개라 '다 받음'으로 보이므로, 목록을 받은 뒤에만 표시해요
  const listsLoaded = Boolean(myTeams.data && myApplications.data);
  if (listsLoaded && schedulesSettled && !schedulesReady) setSchedulesReady(true);

  const teams = useMemo(() => {
    if (!myTeams.data || !myApplications.data || !schedulesReady) return null;
    const overIds = new Set(
      competitionIds.filter((id) => isCompetitionOver(schedules.get(id), now)),
    );
    return toMyTeamList(myTeams.data, myApplications.data, overIds);
  }, [myTeams.data, myApplications.data, schedulesReady, competitionIds, schedules, now]);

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
      focusTeamId={focusTeamId}
      focusKey={focusKey}
      onBrowseContests={onBrowseContests}
      renderDetail={(team, showToast) => (
        <SelectedTeamDetail
          key={team.id}
          team={team}
          roles={roleLookup}
          myUserId={profile?.userId ?? null}
          myNickname={profile?.nickname ?? '나'}
          myApplications={myApplications.data ?? []}
          showToast={showToast}
          onOpenTeam={onOpenTeam}
        />
      )}
    />
  );
}
