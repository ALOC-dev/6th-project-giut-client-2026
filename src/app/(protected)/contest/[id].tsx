import { isAxiosError } from 'axios';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { getCompetitionDetail, setCompetitionScrap } from '@/api';
import { useAllProfileRoles, useMyProfile } from '@/api/profile';
import { useCompetitionTeams, useMyApplications, useSetTeamScrap } from '@/api/team';
import { useToast } from '@/components/ui';
import {
  ContestDetailErrorScreen,
  ContestDetailLoadingScreen,
  ContestDetailScreen,
  ContestNotFoundScreen,
  toRecruitingTeam,
  toRoleLookup,
} from '@/screens/contest-detail';
import type { ContestDetailView } from '@/screens/contests/contestDetail';
import { hasPendingApplication } from '@/screens/team-apply';
import type { Team } from '@/screens/teams';
import { useVerificationStatus } from '@/verification';

type DetailState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error' }
  // scrapped: 받았을 때 내가 스크랩했는지. contest.scraps에 내 것이 들어 있는지 알 때 써요
  | { status: 'ready'; contest: ContestDetailView; scrapped: boolean };

const NOT_FOUND_STATUSES = new Set([400, 404]);
const EMPTY_ROLES = { DEVELOPMENT: [], DESIGN: [], PLANNING: [], MARKETING: [] };

export default function ContestDetailRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const validId = id && /^\d+$/.test(id) ? id : undefined;

  if (!validId) return <ContestNotFoundScreen />;
  return <ContestDetailContent key={validId} id={validId} />;
}

function ContestDetailContent({ id }: { id: string }) {
  const verification = useVerificationStatus();
  const [state, setState] = useState<DetailState>({ status: 'loading' });
  const [bookmarked, setBookmarked] = useState(false);
  const [loadKey, setLoadKey] = useState(0);
  const scrapPendingRef = useRef(false);
  const { show: showToast, props: toastProps } = useToast();

  const contest = state.status === 'ready' ? state.contest : null;
  const isTeamable = Boolean(contest) && contest?.participationType !== 'individual';
  // 인증 여부를 확인한 뒤에 팀 정보를 요청해요
  const canLoadTeams = isTeamable && verification === 'open';

  const teamsQuery = useCompetitionTeams(Number(id), { enabled: canLoadTeams });
  const roles = useAllProfileRoles({ enabled: canLoadTeams });
  const roleLookup = useMemo(() => toRoleLookup(roles.data ?? EMPTY_ROLES), [roles.data]);
  const waitingRoles = !roles.data && !roles.isError;
  const myUserId = useMyProfile().data?.profile?.userId ?? null;
  // 이미 지원한 팀의 카드는 '지원 완료'로 보여줘요. 목록을 받기 전이나 못 받으면 그냥 지원하기예요
  const myApplications = useMyApplications({ enabled: canLoadTeams }).data;
  const { mutateAsync: setTeamScrap } = useSetTeamScrap();
  const teamScrapPendingRef = useRef(new Set<string>());

  const teams = useMemo(
    () =>
      contest && teamsQuery.data && !waitingRoles
        ? teamsQuery.data.teams.map((team) => ({
            ...toRecruitingTeam(team, contest, roleLookup, myUserId),
            applied: hasPendingApplication(myApplications ?? [], team.summary.teamId),
          }))
        : [],
    [contest, teamsQuery.data, waitingRoles, roleLookup, myUserId, myApplications],
  );
  const teamsStatus = teamsQuery.data
    ? waitingRoles
      ? 'loading'
      : 'ready'
    : teamsQuery.isError
      ? 'error'
      : 'loading';

  useEffect(() => {
    const controller = new AbortController();

    getCompetitionDetail(id, controller.signal)
      .then(({ contest, scrapped }) => {
        setState({ status: 'ready', contest, scrapped });
        setBookmarked(scrapped);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const status = isAxiosError(error) ? error.response?.status : undefined;
        setState({
          status: status !== undefined && NOT_FOUND_STATUSES.has(status) ? 'notFound' : 'error',
        });
      });

    return () => controller.abort();
  }, [id, loadKey]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setLoadKey((key) => key + 1);
  }, []);

  const toggleBookmark = useCallback(() => {
    if (scrapPendingRef.current) return;
    scrapPendingRef.current = true;
    const next = !bookmarked;
    setBookmarked(next);

    setCompetitionScrap(id, next)
      .then(setBookmarked)
      .catch(() => {
        setBookmarked(!next);
        showToast(next ? '스크랩하지 못했어요.' : '스크랩을 해제하지 못했어요.');
      })
      .finally(() => {
        scrapPendingRef.current = false;
      });
  }, [bookmarked, id, showToast]);

  const toggleTeamBookmark = useCallback(
    (team: Team) => {
      const pending = teamScrapPendingRef.current;
      if (pending.has(team.id)) return;
      pending.add(team.id);
      const next = !team.bookmarked;

      setTeamScrap({ competitionId: Number(id), teamId: Number(team.id), scrapped: next })
        .catch(() => showToast(next ? '팀을 저장하지 못했어요.' : '팀 저장을 해제하지 못했어요.'))
        .finally(() => pending.delete(team.id));
    },
    [id, setTeamScrap, showToast],
  );

  const createTeam = useCallback(
    () => router.push({ pathname: '/team/create', params: { contestId: id } }),
    [id],
  );

  if (state.status === 'loading') return <ContestDetailLoadingScreen />;
  if (state.status === 'notFound') return <ContestNotFoundScreen />;
  if (state.status === 'error') return <ContestDetailErrorScreen onRetry={retry} />;

  // 서버가 센 수에서 그 뒤로 내가 바꾼 것만 더하거나 빼요. 실패해서 되돌리면 수도 함께 돌아와요
  const scrapCount = Math.max(
    0,
    state.contest.scraps + Number(bookmarked) - Number(state.scrapped),
  );

  return (
    <ContestDetailScreen
      verificationLocked={verification === 'locked'}
      contest={state.contest}
      teams={teams}
      teamCount={teamsQuery.data?.totalElements ?? 0}
      teamsStatus={teamsStatus}
      onRetryTeams={() => void teamsQuery.refetch()}
      onToggleTeamBookmark={toggleTeamBookmark}
      onApplyOwnTeam={() => showToast('내가 만든 팀에는 지원할 수 없어요.')}
      bookmarked={bookmarked}
      scrapCount={scrapCount}
      toast={toastProps}
      onToggleBookmark={toggleBookmark}
      onCreateTeam={createTeam}
      onPressAllTeams={() =>
        router.push({
          pathname: '/contest/[id]/teams',
          params: { id, title: state.contest.title },
        })
      }
    />
  );
}
