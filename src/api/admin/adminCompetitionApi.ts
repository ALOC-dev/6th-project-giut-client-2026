import { adminClient } from './adminClient';
import type { ActivityType, Category } from '@/screens/contests/contest';

import type {
  AdminCompetition,
  AdminCompetitionList,
  AdminCompetitionListParams,
  CompetitionParticipationType,
  CompetitionUrlType,
  PublicationStatus,
} from './adminCompetitionTypes';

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

// PUT /api/admin/competitions/{id} 본문 (UpsertCompetitionRequest)
// activityType, prizeInfo, totalPrizeAmount, participationType은 null이면 기존 값을 그대로 둬요
export type UpsertAdminCompetitionRequest = {
  title: string;
  category: Category;
  activityType: ActivityType | null;
  hostOrganization: string | null;
  totalPrizeAmount: number | null;
  applicationStartAt: string | null;
  applicationEndAt: string | null;
  targetParticipants: string | null;
  summary: string;
  prizeInfo: string | null;
  participationType?: CompetitionParticipationType | null;
  publicationStatus: PublicationStatus;
  urls: { type: CompetitionUrlType; url: string; primary: boolean }[];
};

export async function updateAdminCompetition(
  competitionId: number,
  request: UpsertAdminCompetitionRequest,
): Promise<AdminCompetition> {
  const { data } = await adminClient.put<AdminCompetition>(
    `/api/admin/competitions/${competitionId}`,
    request,
  );
  return data;
}

export type ReviewDecision = 'APPROVE' | 'REJECT';

// 검토 대기(DRAFT) 공모전을 승인해 게시하거나 반려해요. 반려는 사유가 꼭 있어야 해요
export async function reviewAdminCompetition(
  competitionId: number,
  decision: ReviewDecision,
  reason?: string,
): Promise<AdminCompetition> {
  const { data } = await adminClient.patch<AdminCompetition>(
    `/api/admin/competitions/${competitionId}/review`,
    { decision, reason: reason?.trim() ? reason.trim() : undefined },
  );
  return data;
}
