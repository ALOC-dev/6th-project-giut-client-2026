import type { InfiniteData } from '@tanstack/react-query';

import type { CompetitionPage } from '@/api';
import type { TeamPage, TeamSummary } from '@/api/team';
import type { ActivityType, Contest } from '@/screens/contests/contest';

export type PostScrap = {
  kind: 'post';
  contestId: string;
  activityType: ActivityType;
  title: string;
  org: string;
  deadline: string | null; // 접수 마감일이 없으면 null (상시)
  saved: boolean; // 지금 스크랩되어 있는지. 해제해도 다시 누를 수 있게 카드는 남겨요
};

export type TeamScrap = {
  kind: 'team';
  teamId: string;
  name: string;
  contestTitle: string;
  memberCount: number;
  capacity: number;
  closed: boolean;
  saved: boolean;
};

export type Scrap = PostScrap | TeamScrap;

export type ScrapKind = Scrap['kind'];

export function getScrapKey(scrap: Scrap) {
  return scrap.kind === 'post' ? `post-${scrap.contestId}` : `team-${scrap.teamId}`;
}

export function toPostScrap(contest: Contest, saved: boolean): PostScrap {
  return {
    kind: 'post',
    contestId: contest.id,
    activityType: contest.activityType,
    title: contest.title,
    org: contest.org,
    deadline: contest.deadline,
    saved,
  };
}

// 팀의 모집 여부는 status로만 판단해요 (RECRUITING이 아니면 마감)
export function toTeamScrap(team: TeamSummary): TeamScrap {
  return {
    kind: 'team',
    teamId: String(team.teamId),
    name: team.name,
    contestTitle: team.competitionTitle ?? '',
    memberCount: team.currentMemberCount,
    capacity: team.maxMemberCount,
    closed: team.status !== 'RECRUITING',
    saved: team.scrapped,
  };
}

// 페이지를 이어 받는 사이에 스크랩이 바뀌면 같은 항목이 두 페이지에 걸쳐 올 수 있어서 한 번만 남겨요
function uniqueByKey<T extends Scrap>(scraps: T[]): T[] {
  const seen = new Set<string>();
  return scraps.filter((scrap) => {
    const key = getScrapKey(scrap);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// 받은 페이지를 순서대로 이어 붙인 게시물 스크랩
export function toPostScraps(data: InfiniteData<CompetitionPage> | undefined): PostScrap[] {
  return uniqueByKey(
    (data?.pages ?? []).flatMap((page) =>
      page.contests.map((contest) => toPostScrap(contest, page.scrappedIds.includes(contest.id))),
    ),
  );
}

// 받은 페이지를 순서대로 이어 붙인 팀 스크랩
export function toTeamScraps(data: InfiniteData<TeamPage> | undefined): TeamScrap[] {
  return uniqueByKey((data?.pages ?? []).flatMap((page) => page.teams.map(toTeamScrap)));
}
