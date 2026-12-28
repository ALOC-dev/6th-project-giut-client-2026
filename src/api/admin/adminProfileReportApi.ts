import { adminClient } from './adminClient';

export type ProfileReportStatus = 'PENDING' | 'ACTIONED' | 'DISMISSED';

export type ProfileReportReason =
  'SPAM_ADVERTISING' | 'FALSE_INFORMATION_IMPERSONATION' | 'INAPPROPRIATE_BEHAVIOR' | 'OTHER';

// 목록의 한 줄. 닉네임은 없고 사용자 번호만 와요
export type ProfileReportSummary = {
  id: number;
  reporterUserId: number;
  reportedProfileUserId: number;
  reason: ProfileReportReason;
  status: ProfileReportStatus;
  createdAt: string;
};

export type ProfileReportPage = {
  reports: ProfileReportSummary[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

// 상세. snapshot*은 신고가 들어온 순간의 프로필이에요
export type ProfileReportDetail = ProfileReportSummary & {
  description: string | null;
  snapshotNickname: string | null;
  snapshotBio: string | null;
  snapshotProfileImageUrl: string | null;
  reviewedByUserId: number | null;
  reviewedAt: string | null;
  reviewNote: string | null;
};

export type ProfileReportListParams = {
  status?: ProfileReportStatus;
  page?: number;
  size?: number;
};

export type ProfileReportDecision = Exclude<ProfileReportStatus, 'PENDING'>;

export const PROFILE_REPORT_PAGE_SIZE = 20;
export const MAX_REVIEW_NOTE_LENGTH = 1000;

export async function getProfileReports(
  params: ProfileReportListParams,
  signal?: AbortSignal,
): Promise<ProfileReportPage> {
  const { data } = await adminClient.get<ProfileReportPage>('/api/admin/profile-reports', {
    params: {
      status: params.status,
      page: params.page ?? 0,
      size: params.size ?? PROFILE_REPORT_PAGE_SIZE,
    },
    signal,
  });
  return { ...data, reports: data.reports ?? [] };
}

export async function getProfileReport(
  reportId: number,
  signal?: AbortSignal,
): Promise<ProfileReportDetail> {
  const { data } = await adminClient.get<ProfileReportDetail>(
    `/api/admin/profile-reports/${reportId}`,
    { signal },
  );
  return data;
}

// 처리 대기(PENDING) 신고를 처리하거나 기각해요. 되돌릴 수 없어요
// 계정 정지 같은 실제 조치는 따로 해야 해요
export async function reviewProfileReport(
  reportId: number,
  status: ProfileReportDecision,
  reviewNote: string,
): Promise<ProfileReportDetail> {
  const { data } = await adminClient.patch<ProfileReportDetail>(
    `/api/admin/profile-reports/${reportId}/review`,
    { status, reviewNote: reviewNote.trim() },
  );
  return data;
}
