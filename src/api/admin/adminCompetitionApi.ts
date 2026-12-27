import { adminClient } from './adminClient';
import type { AdminCompetitionList, AdminCompetitionListParams } from './adminCompetitionTypes';

// 서버가 한 번에 주는 최대 개수가 20개예요
export const ADMIN_COMPETITION_PAGE_SIZE = 20;

export async function getAdminCompetitions(
  params: AdminCompetitionListParams,
  signal?: AbortSignal,
): Promise<AdminCompetitionList> {
  const keyword = params.keyword?.trim();
  const { data } = await adminClient.get<AdminCompetitionList>('/api/admin/competitions', {
    params: {
      page: params.page ?? 0,
      size: params.size ?? ADMIN_COMPETITION_PAGE_SIZE,
      keyword: keyword ? keyword : undefined,
      category: params.category,
      activityType: params.activityType,
      publicationStatus: params.publicationStatus,
    },
    signal,
  });
  return { ...data, competitions: data.competitions ?? [] };
}

// 공모전 보관 (서버는 ARCHIVED로 바꾸는 논리 삭제)
export async function archiveAdminCompetition(competitionId: number) {
  await adminClient.delete(`/api/admin/competitions/${competitionId}`);
}
