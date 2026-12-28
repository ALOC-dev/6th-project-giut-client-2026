import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  getProfileReport,
  getProfileReports,
  reviewProfileReport,
  type ProfileReportDecision,
  type ProfileReportListParams,
  type ProfileReportStatus,
} from './adminProfileReportApi';
import { ADMIN_QUERY_ROOT } from './adminQueryKeys';

export const adminProfileReportKeys = {
  all: [...ADMIN_QUERY_ROOT, 'profile-reports'] as const,
  list: (params: ProfileReportListParams) =>
    [...adminProfileReportKeys.all, 'list', params] as const,
  count: (status: ProfileReportStatus) => [...adminProfileReportKeys.all, 'count', status] as const,
  detail: (reportId: number) => [...adminProfileReportKeys.all, 'detail', reportId] as const,
};

export function useProfileReports(params: ProfileReportListParams) {
  return useQuery({
    queryKey: adminProfileReportKeys.list(params),
    queryFn: ({ signal }) => getProfileReports(params, signal),
    placeholderData: keepPreviousData,
  });
}

// 탭 옆 건수: 건수 API가 없어서 1개만 받아 전체 개수(totalElements)를 써요
export function useProfileReportCount(status: ProfileReportStatus) {
  return useQuery({
    queryKey: adminProfileReportKeys.count(status),
    queryFn: ({ signal }) => getProfileReports({ status, page: 0, size: 1 }, signal),
    select: (data) => data.totalElements,
  });
}

export function useProfileReport(reportId: number | null) {
  return useQuery({
    queryKey: adminProfileReportKeys.detail(reportId ?? 0),
    queryFn: ({ signal }) => getProfileReport(reportId as number, signal),
    enabled: reportId !== null,
  });
}

export type ReviewProfileReportInput = {
  reportId: number;
  status: ProfileReportDecision;
  reviewNote: string;
};

export function useReviewProfileReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ reportId, status, reviewNote }: ReviewProfileReportInput) =>
      reviewProfileReport(reportId, status, reviewNote),
    onSuccess: (detail) => {
      queryClient.setQueryData(adminProfileReportKeys.detail(detail.id), detail);
    },
    // 이미 처리된 신고(409)여도 목록과 건수를 새로 받아요
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminProfileReportKeys.all }),
  });
}
