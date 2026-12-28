import type {
  ProfileReportDecision,
  ProfileReportReason,
  ProfileReportStatus,
  ProfileReportSummary,
} from '@/api/admin/adminProfileReportApi';
import { getApiErrorMessage, getApiErrorStatus } from '@/api/errors';
import { color } from '@/theme';

import { formatKstShort } from '../adminDateTime';

export const PROFILE_REPORT_TABS: { status: ProfileReportStatus; label: string }[] = [
  { status: 'PENDING', label: '처리 대기' },
  { status: 'ACTIONED', label: '처리' },
  { status: 'DISMISSED', label: '기각' },
];

export const REPORT_REASON_LABEL: Record<ProfileReportReason, string> = {
  SPAM_ADVERTISING: '스팸·광고',
  FALSE_INFORMATION_IMPERSONATION: '허위 정보·사칭',
  INAPPROPRIATE_BEHAVIOR: '부적절한 행동',
  OTHER: '기타',
};

export const REPORT_STATUS: Record<ProfileReportStatus, { label: string; color: string }> = {
  PENDING: { label: '처리 대기', color: color.roleMktText },
  ACTIONED: { label: '처리', color: color.brandStrong },
  DISMISSED: { label: '기각', color: color.textSecondary },
};

export const REPORT_DECISIONS: { value: ProfileReportDecision; label: string; submit: string }[] = [
  { value: 'ACTIONED', label: '처리', submit: '처리하기' },
  { value: 'DISMISSED', label: '기각', submit: '기각하기' },
];

export const formatUserId = (userId: number | null | undefined) =>
  userId === null || userId === undefined ? '—' : `사용자 #${userId}`;

export type ProfileReportRow = {
  id: number;
  reportedUser: string;
  reason: string;
  reporter: string;
  createdAt: string;
};

export function toProfileReportRow(report: ProfileReportSummary): ProfileReportRow {
  return {
    id: report.id,
    reportedUser: formatUserId(report.reportedProfileUserId),
    reason: REPORT_REASON_LABEL[report.reason] ?? report.reason,
    reporter: formatUserId(report.reporterUserId),
    createdAt: formatKstShort(report.createdAt),
  };
}

export function getReviewReportErrorMessage(error: unknown): string {
  const status = getApiErrorStatus(error);
  if (status === 409) return '이미 처리된 신고예요. 목록을 새로 불러왔어요.';
  if (status === 404) return '신고를 찾을 수 없어요. 목록을 새로 고쳐주세요.';
  if (status === null) return '인터넷 연결을 확인하고 다시 시도해주세요.';
  return getApiErrorMessage(error) ?? '잠시 후 다시 시도해주세요.';
}
