import type { TeamDraft } from './useTeamDraft';

// 활동 방식, 회의 횟수, 만나는 곳, 협업 도구. 팀 만들기와 팀 정보 수정이 함께 써요
export type TeamActivityValue = Pick<TeamDraft, 'mode' | 'meetings' | 'place' | 'tools'>;

// 온라인은 협업 도구, 오프라인은 만나는 곳, 혼합은 둘 다 있어야 해요
export function isActivityComplete({ mode, meetings, place, tools }: TeamActivityValue) {
  if (!mode || meetings === 0) return false;
  if (mode === '온라인') return tools.length > 0;
  if (mode === '오프라인') return Boolean(place);
  return Boolean(place) && tools.length > 0;
}
