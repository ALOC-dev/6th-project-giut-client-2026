import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';

import { useCompetitionSchedules } from '@/api';
import { useAllProfileRoles, useMyProfile } from '@/api/profile';
import { teamKeys, useMyApplications, useMyTeams } from '@/api/team';
import { ErrorView, LoadingView } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { toRoleLookup } from '@/screens/contest-detail/recruitingTeam';

import { MyTeamScreen } from './MyTeamScreen';
import { isCompetitionOver, toMyTeamCompetitionIds, toMyTeamList } from './myTeamModel';
import { SelectedTeamDetail } from './SelectedTeamDetail';

const EMPTY_ROLES = { DEVELOPMENT: [], DESIGN: [], PLANNING: [], MARKETING: [] };
// 고른 팀 상세가 쓰는 쿼리 (받은 지원서, 팀원, 팀 정보)
const SELECTED_TEAM_KEYS = new Set(['applications', 'members', 'detail']);
// 탭을 자주 오가도 요청이 몰리지 않게, 받은 지 이 시간이 안 지났으면 다시 들어와도 받지 않아요
export const FOCUS_REFRESH_INTERVAL_MS = 30 * 1000;

export type MyTeamTabProps = {
  onBrowseContests: () => void;
  onOpenTeam: (teamId: string) => void;
};

/** 내 팀 탭. 내 팀과 지원 목록을 불러와 접수가 끝난 공모전의 팀을 빼고 보여줘요. */
export function MyTeamTab({ onBrowseContests, onOpenTeam }: MyTeamTabProps) {
  const myTeams = useMyTeams();
  const myApplications = useMyApplications();
  const roles = useAllProfileRoles();
  const myProfile = useMyProfile();
  const roleLookup = useMemo(() => toRoleLookup(roles.data ?? EMPTY_ROLES), [roles.data]);
  const waitingRoles = !roles.data && !roles.isError;
  const queryClient = useQueryClient();
  const { refetch: refetchMyTeams } = myTeams;
  const { refetch: refetchMyApplications } = myApplications;

  // 새 지원자나 내 지원 결과처럼 다른 사람이 바꾼 내용은 이 기기에서 알 수 없어서, 다시 받아야 보여요
  // 띄워 둔 화면의 내 팀, 내 지원, 고른 팀 상세(지원서, 팀원)를 함께 다시 받아요
  const refresh = useCallback(async () => {
    const results = await Promise.all([
      refetchMyTeams(),
      refetchMyApplications(),
      // throwOnError가 없으면 실패해도 그냥 끝나서, 실패를 알 수 있게 켜요
      queryClient
        .refetchQueries(
          {
            type: 'active',
            predicate: ({ queryKey }) =>
              queryKey[0] === teamKeys.all[0] && SELECTED_TEAM_KEYS.has(String(queryKey[1])),
          },
          { throwOnError: true },
        )
        .then(
          () => ({ isError: false }),
          () => ({ isError: true }),
        ),
    ]);
    return { isError: results.some((result) => result.isError) };
  }, [queryClient, refetchMyApplications, refetchMyTeams]);

  // 탭은 다른 탭으로 가도 꺼지지 않아서, 다시 들어올 때 새로 받아요
  // 처음 열릴 때는 쿼리가 이미 받고 있어서 건너뛰어요
  // 내 팀과 내 지원을 둘 다 받은 지 30초가 안 됐으면 건너뛰어요. 당겨서 새로고침은 언제나 받아요
  const focusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!focusedOnce.current) {
        focusedOnce.current = true;
        return;
      }
      const lastUpdatedAt = Math.min(
        queryClient.getQueryState(teamKeys.mine())?.dataUpdatedAt ?? 0,
        queryClient.getQueryState(teamKeys.myApplications())?.dataUpdatedAt ?? 0,
      );
      if (Date.now() - lastUpdatedAt < FOCUS_REFRESH_INTERVAL_MS) return;
      void refresh();
    }, [queryClient, refresh]),
  );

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
      onBrowseContests={onBrowseContests}
      onRefresh={refresh}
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
