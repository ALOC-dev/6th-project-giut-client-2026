import type { IngestionFailure, IngestionFailureType } from '@/api/admin/adminIngestionApi';
import { color } from '@/theme';

export const INGESTION_FAILURE_TYPES: {
  type: IngestionFailureType;
  label: string;
  color: string;
}[] = [
  { type: 'INVALID_FORMAT', label: '형식 오류', color: color.roleMktText },
  { type: 'INVALID_FIELD', label: '항목 오류', color: color.roleMktText },
  { type: 'REJECTED', label: '활동 아님', color: color.textSecondary },
  { type: 'DUPLICATE', label: '중복', color: color.brandStrong },
  { type: 'UNEXPECTED', label: '알 수 없는 오류', color: color.dangerStrong },
];

const TYPE_INFO = Object.fromEntries(INGESTION_FAILURE_TYPES.map((item) => [item.type, item]));

export type IngestionFailureFilter = 'ALL' | IngestionFailureType;

// 오늘, 7일, 30일. 오늘을 포함해 며칠 치를 볼지예요
export type IngestionRange = 1 | 7 | 30;

export const INGESTION_RANGES: { value: IngestionRange; label: string }[] = [
  { value: 1, label: '오늘' },
  { value: 7, label: '7일' },
  { value: 30, label: '30일' },
];

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const pad = (n: number) => String(n).padStart(2, '0');

// 기간의 시작 시각(ISO). 한국 시간 자정 기준으로, 오늘을 포함해 days일 전 자정이에요
export function getRangeStart(days: IngestionRange, now: Date): string {
  const kstNow = now.getTime() + KST_OFFSET_MS;
  const kstMidnight = Math.floor(kstNow / DAY_MS) * DAY_MS;
  return new Date(kstMidnight - (days - 1) * DAY_MS - KST_OFFSET_MS).toISOString();
}

// '12.03 09:14' (한국 시간)
export function formatReceivedAt(value: string): string {
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return '—';
  const kst = new Date(time + KST_OFFSET_MS);
  return `${pad(kst.getUTCMonth() + 1)}.${pad(kst.getUTCDate())} ${pad(kst.getUTCHours())}:${pad(kst.getUTCMinutes())}`;
}

// 원본은 AI 서버가 보낸 그대로라 읽기 좋게 들여쓰기해요. JSON이 아니면 그대로 보여줘요
export function formatRawPayload(raw: string | null): string {
  if (!raw?.trim()) return '받은 원본이 없어요.';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

// AI가 보낸 주소라 http(s)만 링크로 열어요 (javascript: 같은 주소를 막아요)
export function toSafeUrl(value: string | null): string | null {
  const url = value?.trim();
  if (!url || !/^https?:\/\/[^\s]+$/i.test(url)) return null;
  return url;
}

export type IngestionFailureRow = {
  id: number;
  receivedAt: string;
  batch: string;
  title: string;
  titleMissing: boolean;
  url: string | null;
  urlLabel: string | null;
  typeLabel: string;
  typeColor: string;
  message: string;
  raw: string;
};

export function toIngestionFailureRow(failure: IngestionFailure): IngestionFailureRow {
  const info = TYPE_INFO[failure.failureType] ?? {
    label: failure.failureType,
    color: color.textSecondary,
  };
  const title = failure.title?.trim();
  const url = toSafeUrl(failure.primaryUrl);

  return {
    id: failure.id,
    receivedAt: formatReceivedAt(failure.receivedAt),
    batch: `${failure.batchId} · ${failure.itemIndex}`,
    title: title || '제목을 읽지 못했어요',
    titleMissing: !title,
    url,
    urlLabel: url ? url.replace(/^https?:\/\//i, '') : null,
    typeLabel: info.label,
    typeColor: info.color,
    message: failure.errorMessage?.trim() || '오류 내용이 없어요.',
    raw: formatRawPayload(failure.rawPayload),
  };
}
