import { useQueryClient, type InfiniteData, type QueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

import { competitionKeys, setCompetitionScrap, type CompetitionPage } from '@/api';
import { setTeamScrap, teamKeys, type TeamPage } from '@/api/team';

import { getScrapKey, type Scrap } from './scrap';

const queryKeyOf = (scrap: Scrap) =>
  scrap.kind === 'post' ? competitionKeys.scraps() : teamKeys.scraps();

// 받은 스크랩 목록 캐시에서 이 카드의 스크랩 여부만 바꿔요. 카드는 목록에 그대로 남아요
function storeSaved(queryClient: QueryClient, scrap: Scrap, saved: boolean) {
  if (scrap.kind === 'post') {
    const { contestId } = scrap;
    queryClient.setQueryData<InfiniteData<CompetitionPage>>(
      competitionKeys.scraps(),
      (data) =>
        data && {
          ...data,
          pages: data.pages.map((page) => {
            const others = page.scrappedIds.filter((id) => id !== contestId);
            const inPage = page.contests.some((contest) => contest.id === contestId);
            return { ...page, scrappedIds: saved && inPage ? [...others, contestId] : others };
          }),
        },
    );
    return;
  }

  const teamId = Number(scrap.teamId);
  queryClient.setQueryData<InfiniteData<TeamPage>>(
    teamKeys.scraps(),
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          teams: page.teams.map((team) =>
            team.teamId === teamId ? { ...team, scrapped: saved } : team,
          ),
        })),
      },
  );
}

const sendScrap = (scrap: Scrap, saved: boolean) =>
  scrap.kind === 'post'
    ? setCompetitionScrap(scrap.contestId, saved)
    : setTeamScrap(Number(scrap.teamId), saved);

// 마이페이지 스크랩 카드의 북마크. 먼저 화면에 반영하고, 실패하면 되돌린 뒤 onFail로 알려요
// 같은 카드를 빠르게 여러 번 누르면 요청을 순서대로 보내고 마지막에 누른 상태를 따라요
export function useScrapToggle(onFail: (scrap: Scrap, saved: boolean) => void) {
  const queryClient = useQueryClient();
  const queue = useRef(new Map<string, Promise<unknown>>());
  // 카드마다 마지막으로 누른 상태와 순번. 캐시 반영보다 빨리 다시 눌러도 다음 상태를 알 수 있어요
  const latest = useRef(new Map<string, { order: number; saved: boolean }>());

  return (scrap: Scrap) => {
    const key = getScrapKey(scrap);
    const last = latest.current.get(key);
    const saved = !(last ? last.saved : scrap.saved);
    const order = (last?.order ?? 0) + 1;
    latest.current.set(key, { order, saved });
    const isLatest = () => latest.current.get(key)?.order === order;

    // 받는 중이던 목록이 바뀌기 전 상태로 덮어쓰지 않게 먼저 멈추고 반영해요
    const stored = queryClient
      .cancelQueries({ queryKey: queryKeyOf(scrap) })
      .then(() => storeSaved(queryClient, scrap, saved));

    // 화면에 반영한 뒤에 보내야 실패했을 때 되돌린 상태가 덮이지 않아요
    const previous = queue.current.get(key) ?? Promise.resolve();
    const request = Promise.all([previous.catch(() => undefined), stored]).then(() =>
      sendScrap(scrap, saved),
    );
    queue.current.set(key, request);

    request
      .then((result) => {
        if (isLatest()) storeSaved(queryClient, scrap, result);
      })
      .catch(() => {
        // 그 사이 다시 눌렀으면 마지막 요청의 결과를 따라요
        if (!isLatest()) return;
        storeSaved(queryClient, scrap, !saved);
        onFail(scrap, saved);
      })
      .finally(() => {
        // 보낼 요청이 다 끝나면 캐시가 서버 상태라서 다음에 누를 땐 카드 상태부터 봐요
        if (queue.current.get(key) !== request) return;
        queue.current.delete(key);
        latest.current.delete(key);
      });
  };
}
