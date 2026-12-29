import { keepPreviousData, useQuery } from '@tanstack/react-query';

import {
  getIngestionFailures,
  getIngestionFailureSummary,
  type IngestionFailureListParams,
} from './adminIngestionApi';
import { ADMIN_QUERY_ROOT } from './adminQueryKeys';

export const adminIngestionKeys = {
  all: [...ADMIN_QUERY_ROOT, 'ingestion-failures'] as const,
  list: (params: IngestionFailureListParams) =>
    [...adminIngestionKeys.all, 'list', params] as const,
  summary: (params: Pick<IngestionFailureListParams, 'from' | 'to'>) =>
    [...adminIngestionKeys.all, 'summary', params] as const,
};

export function useIngestionFailures(params: IngestionFailureListParams) {
  return useQuery({
    queryKey: adminIngestionKeys.list(params),
    queryFn: ({ signal }) => getIngestionFailures(params, signal),
    // 기간·유형·페이지를 바꾸는 동안 이전 표를 그대로 보여줘요
    placeholderData: keepPreviousData,
  });
}

export function useIngestionFailureSummary(
  params: Pick<IngestionFailureListParams, 'from' | 'to'>,
) {
  return useQuery({
    queryKey: adminIngestionKeys.summary(params),
    queryFn: ({ signal }) => getIngestionFailureSummary(params, signal),
    placeholderData: keepPreviousData,
  });
}
