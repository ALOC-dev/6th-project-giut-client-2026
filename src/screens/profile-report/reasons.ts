import type { ProfileReportReason } from '@/api/profile';

// 신고 사유 선택지 (화면에 나오는 순서)
export const REPORT_REASONS: readonly { key: ProfileReportReason; label: string }[] = [
  { key: 'SPAM_ADVERTISING', label: '스팸·광고' },
  { key: 'FALSE_INFORMATION_IMPERSONATION', label: '허위 정보·사칭' },
  { key: 'INAPPROPRIATE_BEHAVIOR', label: '부적절한 행동' },
  { key: 'OTHER', label: '기타' },
];

export const MAX_REPORT_DESCRIPTION_LENGTH = 1000;
