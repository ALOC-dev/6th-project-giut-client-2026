import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef } from 'react';

import { useAllProfileRoles, useMyProfile } from '@/api/profile';
import { useCompetitionTeamPages, useMyApplications, useSetTeamScrap } from '@/api/team';
import { useToast } from '@/components/ui';
import { ContestNotFoundScreen, toRecruitingTeam, toRoleLookup } from '@/screens/contest-detail';
import { joinTeamPages, RecruitingTeamsScreen } from '@/screens/recruiting-teams';
import { hasPendingApplication } from '@/screens/team-apply';
import type { Team } from '@/screens/teams';

const EMPTY_ROLES = { DEVELOPMENT: [], DESIGN: [], PLANNING: [], MARKETING: [] };

const firstParam = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

// 공모전의 모집 중인 팀 전체보기
// 공모전 제목은 공모전 상세에서 넘겨받아요. 공모전 상세 API는 부를 때마다 조회수가 올라가서 다시 부르지 않아요
export default function RecruitingTeamsRoute() {
  const params = useLocalSearchParams<{ id?: string | string[]; title?: string | string[] }>();
  const id = firstParam(params.id) ?? '';
  const contestTitle = firstParam(params.title) || undefined;

  // 잘못된 링크로 들어오면 요청을 보내지 않고 바로 알려요
  if (!/^\d+$/.test(id) || Number(id) <= 0) return <ContestNotFoundScreen />;
  return <RecruitingTeamsContent key={id} id={id} contestTitle={contestTitle} />;
}

function RecruitingTeamsContent({ id, contestTitle }: { id: string; contestTitle?: string }) {
  const competitionId = Number(id);
  const pages = useCompetitionTeamPages(competitionId);
  // 역할 이름을 못 받아도 팀은 보여줘요 (공모전 상세와 같아요)
  const roles = useAllProfileRoles();
  const roleLookup = useMemo(() => toRoleLookup(roles.data ?? EMPTY_ROLES), [roles.data]);
  const waitingRoles = !roles.data && !roles.isError;
  const myUserId = useMyProfile().data?.profile?.userId ?? null;
  // 이미 지원한 팀의 카드는 '지원 완료'로 보여줘요 (공모전 상세와 같아요)
  const myApplications = useMyApplications().data;

  const { show: showToast, props: toastProps } = useToast();
  const { mutateAsync: setTeamScrap } = useSetTeamScrap();
  const scrapPendingRef = useRef(new Set<string>());

  // 카드에는 공모전 마감일이 나오지 않아서 비워둬요 (팀 상세는 따로 받아요)
  const teams = useMemo(
    () =>
      pages.data && !waitingRoles
        ? joinTeamPages(pages.data.pages).map((team) => ({
            ...toRecruitingTeam(team, { id, deadline: null }, roleLookup, myUserId),
            applied: hasPendingApplication(myApplications ?? [], team.summary.teamId),
          }))
        : undefined,
    [pages.data, waitingRoles, id, roleLookup, myUserId, myApplications],
  );

  // 누르자마자 저장 모양이 바뀌고 (공모전 상세와 팀 상세도 함께), 실패하면 되돌려요
  const toggleBookmark = (team: Team) => {
    const pending = scrapPendingRef.current;
    if (pending.has(team.id)) return;
    pending.add(team.id);
    const next = !team.bookmarked;

    setTeamScrap({ competitionId, teamId: Number(team.id), scrapped: next })
      .catch(() => showToast(next ? '팀을 저장하지 못했어요.' : '팀 저장을 해제하지 못했어요.'))
      .finally(() => pending.delete(team.id));
  };

  const apply = (team: Team) => {
    if (team.isMine) {
      showToast('내가 만든 팀에는 지원할 수 없어요.');
      return;
    }
    router.push({ pathname: '/team/[id]/apply', params: { id: team.id } });
  };

  return (
    <RecruitingTeamsScreen
      contestTitle={contestTitle}
      teamCount={pages.data?.pages[0]?.totalElements}
      teams={teams}
      isError={pages.isError && !pages.data}
      onRetry={() => void pages.refetch()}
      hasNextPage={pages.hasNextPage}
      isFetchingNextPage={pages.isFetchingNextPage}
      loadMoreError={pages.isFetchNextPageError}
      onLoadMore={() => void pages.fetchNextPage()}
      onPressTeam={(team) => router.push({ pathname: '/team/[id]', params: { id: team.id } })}
      onToggleBookmark={toggleBookmark}
      onPressApply={apply}
      onCreateTeam={() => router.push({ pathname: '/team/create', params: { contestId: id } })}
      toast={toastProps}
    />
  );
}
