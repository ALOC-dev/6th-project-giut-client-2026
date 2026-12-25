import { getContestDetail } from '@/screens/contests/detailMocks';
import { getTeam, isTeamClosed } from '@/screens/teams';

import type { Scrap } from './scrap';

// 기존 공모전·팀 목데이터를 참조해서 카드를 누르면 상세 화면으로 이동할 수 있어요
function postScrap(contestId: string): Scrap[] {
  const contest = getContestDetail(contestId);
  if (!contest) return [];
  const { activityType, title, org, deadline } = contest;
  return [{ kind: 'post', contestId, activityType, title, org, deadline }];
}

function teamScrap(teamId: string): Scrap[] {
  const team = getTeam(teamId);
  if (!team) return [];
  return [
    {
      kind: 'team',
      teamId,
      name: team.name,
      contestTitle: getContestDetail(team.contestId)?.title ?? '',
      memberCount: team.members.length,
      capacity: team.capacity,
      closed: isTeamClosed(team),
    },
  ];
}

// 게시물 6 + 팀 3
export const MOCK_SCRAPS: Scrap[] = [
  ...postScrap('11'),
  ...teamScrap('12'),
  ...postScrap('07'),
  ...postScrap('25'),
  ...teamScrap('7'),
  ...postScrap('08'),
  ...postScrap('26'),
  ...teamScrap('5'),
  ...postScrap('04'),
];
