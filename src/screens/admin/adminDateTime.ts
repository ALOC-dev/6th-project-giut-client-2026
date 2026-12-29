// 관리자 화면의 시각 표시. 서버 시각(ISO, UTC)을 한국 시간으로 보여줘요

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const pad = (n: number) => String(n).padStart(2, '0');

function toKst(value: string | null | undefined): Date | null {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : new Date(time + KST_OFFSET_MS);
}

// '12.03 09:14'
export function formatKstShort(value: string | null | undefined): string {
  const kst = toKst(value);
  if (!kst) return '—';
  return `${pad(kst.getUTCMonth() + 1)}.${pad(kst.getUTCDate())} ${pad(kst.getUTCHours())}:${pad(kst.getUTCMinutes())}`;
}

// '2026-12-03 09:14'
export function formatKstFull(value: string | null | undefined): string {
  const kst = toKst(value);
  if (!kst) return '—';
  return `${kst.getUTCFullYear()}-${pad(kst.getUTCMonth() + 1)}-${pad(kst.getUTCDate())} ${pad(kst.getUTCHours())}:${pad(kst.getUTCMinutes())}`;
}
