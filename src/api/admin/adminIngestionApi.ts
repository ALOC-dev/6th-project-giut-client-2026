import { adminClient } from './adminClient';

// AI 일괄 수집(배치 등록)에서 저장하지 못한 공고의 실패 유형
export type IngestionFailureType =
  'INVALID_FORMAT' | 'INVALID_FIELD' | 'REJECTED' | 'DUPLICATE' | 'UNEXPECTED';

export type IngestionFailure = {
  id: number;
  batchId: string;
  itemIndex: number;
  failureType: IngestionFailureType;
  errorMessage: string | null;
  title: string | null;
  primaryUrl: string | null;
  // AI 서버가 보낸 해당 공고의 원본 JSON 문자열
  rawPayload: string | null;
  receivedAt: string;
};

export type IngestionFailureList = {
  failures: IngestionFailure[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
};

// from은 포함, to는 미포함. 둘 다 데이터가 들어온 시각(receivedAt) 기준 ISO-8601이에요
export type IngestionFailureListParams = {
  from?: string;
  to?: string;
  failureType?: IngestionFailureType;
  batchId?: string;
  page?: number;
  size?: number;
};

export type IngestionFailureSummary = {
  from: string | null;
  to: string | null;
  total: number;
  byType: Partial<Record<IngestionFailureType, number>>;
};

export const INGESTION_FAILURE_PAGE_SIZE = 20;

export async function getIngestionFailures(
  params: IngestionFailureListParams,
  signal?: AbortSignal,
): Promise<IngestionFailureList> {
  const { data } = await adminClient.get<IngestionFailureList>(
    '/api/admin/competitions/ingestion-failures',
    {
      params: {
        from: params.from,
        to: params.to,
        failureType: params.failureType,
        batchId: params.batchId,
        page: params.page ?? 0,
        size: params.size ?? INGESTION_FAILURE_PAGE_SIZE,
      },
      signal,
    },
  );
  return { ...data, failures: data.failures ?? [] };
}

export async function getIngestionFailureSummary(
  params: Pick<IngestionFailureListParams, 'from' | 'to'>,
  signal?: AbortSignal,
): Promise<IngestionFailureSummary> {
  const { data } = await adminClient.get<IngestionFailureSummary>(
    '/api/admin/competitions/ingestion-failures/summary',
    { params: { from: params.from, to: params.to }, signal },
  );
  return { ...data, total: data.total ?? 0, byType: data.byType ?? {} };
}
