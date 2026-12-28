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
      closed: params.closed,
    },
    signal,
  });
  return { ...data, competitions: data.competitions ?? [] };
}

// 공모전 삭제 (서버는 ARCHIVED로 바꾸는 논리 삭제라 기록은 남고, 되돌릴 수 없어요)
export async function archiveAdminCompetition(competitionId: number) {
  await adminClient.delete(`/api/admin/competitions/${competitionId}`);
}

export type ArchiveManyResult = { archivedIds: number[]; failedIds: number[] };

// 여러 개 삭제. 한 번에 지우는 API가 없어서 하나씩 요청하고, 서버에 무리가 없게 몇 개씩 나눠 보내요
// 일부가 실패해도 나머지는 계속 지우고, 성공·실패한 ID를 나눠 돌려줘요
export async function archiveAdminCompetitions(
  competitionIds: number[],
  concurrency = 4,
): Promise<ArchiveManyResult> {
  const archivedIds: number[] = [];
  const failedIds: number[] = [];
  for (let start = 0; start < competitionIds.length; start += concurrency) {
    const chunk = competitionIds.slice(start, start + concurrency);
    const results = await Promise.allSettled(chunk.map((id) => archiveAdminCompetition(id)));
    results.forEach((result, index) =>
      (result.status === 'fulfilled' ? archivedIds : failedIds).push(chunk[index]),
    );
  }
  return { archivedIds, failedIds };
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

// 관리자가 공모전을 직접 등록해요. 대표 링크는 정확히 하나여야 해요
// PUBLISHED로 등록하면 바로 게시되고, DRAFT로 등록하면 검토 대기가 돼요
export async function createAdminCompetition(
  request: UpsertAdminCompetitionRequest,
): Promise<AdminCompetition> {
  const { data } = await adminClient.post<AdminCompetition>('/api/admin/competitions', request);
  return data;
}
