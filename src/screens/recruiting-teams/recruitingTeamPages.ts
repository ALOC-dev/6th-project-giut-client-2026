import type { CompetitionTeam, CompetitionTeamPage } from '@/api/team';

// 받은 페이지를 이어 붙여요
// 보는 중에 새 팀이 생기면 서버 목록이 한 칸씩 밀려서, 다음 페이지에 이미 받은 팀이 또 올 수 있어요. 처음 받은 것만 남겨요
export function joinTeamPages(pages: CompetitionTeamPage[]): CompetitionTeam[] {
  const seen = new Set<number>();
  return pages.flatMap((page) =>
    page.teams.filter(({ summary }) => {
      if (seen.has(summary.teamId)) return false;
      seen.add(summary.teamId);
      return true;
    }),
  );
}
