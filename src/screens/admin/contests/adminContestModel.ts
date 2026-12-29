import type {
  AdminCompetition,
  AdminCompetitionListParams,
  PublicationStatus,
} from '@/api/admin/adminCompetitionTypes';
import { ACTIVITY_LABEL, CATEGORY_LABEL } from '@/screens/contests/contest';
import { formatMonthDay, formatWeekday, getDday } from '@/utils/date';

// CLOSED(마감): 게시 중인데 접수 마감이 지난 공모전. 서버 상태값은 아니고 closed 조건으로 걸러요
export type AdminContestTab = 'ALL' | PublicationStatus | 'CLOSED';

export const ADMIN_CONTEST_TABS: { key: AdminContestTab; label: string }[] = [
  { key: 'ALL', label: '전체' },
  { key: 'DRAFT', label: '검토 대기' },
  { key: 'PUBLISHED', label: '게시 중' },
  { key: 'CLOSED', label: '마감' },
  { key: 'REJECTED', label: '반려' },
  { key: 'ARCHIVED', label: '삭제됨' },
];

export const PUBLICATION_LABEL: Record<PublicationStatus, string> = {
  DRAFT: '검토 대기',
  PUBLISHED: '게시 중',
  REJECTED: '반려',
  ARCHIVED: '삭제됨',
};

// 여러 개 고르기는 삭제용이라, 삭제할 수 있는 줄만 고를 수 있어요
export function canSelectRow(row: AdminContestRow) {
  return row.actions.includes('archive');
}

// 탭별 목록 조건. 게시 중은 마감 안 된 것만, 마감은 게시 중이면서 마감된 것만
export function toTabFilter(
  tab: AdminContestTab,
): Pick<AdminCompetitionListParams, 'publicationStatus' | 'closed'> {
  switch (tab) {
    case 'ALL':
      return {};
    case 'PUBLISHED':
      return { publicationStatus: 'PUBLISHED', closed: false };
    case 'CLOSED':
      return { publicationStatus: 'PUBLISHED', closed: true };
    default:
      return { publicationStatus: tab };
  }
}

// 표의 상태별 버튼
export type AdminContestAction = 'review' | 'edit' | 'archive';

// 게시 상태 칸의 표시. 게시 중이어도 접수 기간이 지났으면 '마감'으로 보여줘요
export type AdminContestStatusTone = PublicationStatus | 'CLOSED';

export type AdminContestRow = {
  id: number;
  title: string;
  subtitle: string;
  activityLabel: string;
  categoryLabel: string;
  period: string;
  dday: string | null;
  status: PublicationStatus;
  statusTone: AdminContestStatusTone;
  statusLabel: string;
  actions: AdminContestAction[];
};

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const pad = (n: number) => String(n).padStart(2, '0');

// 서버 시각(ISO) → 한국 날짜 'YYYY-MM-DD'
export function toKstDate(dateTime: string | null): string | null {
  if (!dateTime) return null;
  const time = new Date(dateTime).getTime();
  if (Number.isNaN(time)) return null;
  const kst = new Date(time + KST_OFFSET_MS);
  return `${kst.getUTCFullYear()}-${pad(kst.getUTCMonth() + 1)}-${pad(kst.getUTCDate())}`;
}

// '11.20 – 12.19 (토)'. 마감일이 없으면 '11.20 – 마감일 없음'
export function formatApplicationPeriod(startAt: string | null, endAt: string | null): string {
  const start = toKstDate(startAt);
  const end = toKstDate(endAt);
  const startText = start ? formatMonthDay(start) : '';
  const endText = end ? `${formatMonthDay(end)} (${formatWeekday(end)})` : '마감일 없음';
  return startText ? `${startText} – ${endText}` : endText;
}

// 마감까지 남은 날: 'D-16', 'D-DAY'. 마감일이 없거나 이미 지났으면 null
// (지난 건 행마다 따로 정해요. toAdminContestRow 참고)
export function formatDeadline(endAt: string | null, now: Date): string | null {
  const end = toKstDate(endAt);
  if (!end) return null;
  const dday = getDday(end, now);
  if (dday < 0) return null;
  if (dday === 0) return 'D-DAY';
  return `D-${dday}`;
}

function actionsOf(status: PublicationStatus): AdminContestAction[] {
  switch (status) {
    case 'DRAFT':
      return ['review'];
    case 'PUBLISHED':
      return ['edit', 'archive'];
    case 'REJECTED':
      return ['archive'];
    case 'ARCHIVED':
      return [];
  }
}

function isClosed(endAt: string | null, now: Date) {
  const end = toKstDate(endAt);
  return end !== null && getDday(end, now) < 0;
}

export function toAdminContestRow(competition: AdminCompetition, now: Date): AdminContestRow {
  const status = competition.publicationStatus;
  const pastDeadline = isClosed(competition.applicationEndAt, now);
  const closed = status === 'PUBLISHED' && pastDeadline;
  const host = competition.hostOrganization?.trim();
  const activityLabel = competition.activityType
    ? ACTIVITY_LABEL[competition.activityType]
    : competition.activityTypeName || '-';

  return {
    id: competition.id,
    title: competition.title,
    subtitle: host ? `${host} · #${competition.id}` : `#${competition.id}`,
    activityLabel,
    categoryLabel: CATEGORY_LABEL[competition.category] ?? '-',
    period: formatApplicationPeriod(competition.applicationStartAt, competition.applicationEndAt),
    // 마감이 지났을 때: 게시 중이면 게시 상태 칸에 '마감'이 보여서 여기엔 안 적어요
    // 검토 대기·반려는 게시 상태 칸에 마감이 안 보여서, 이미 끝난 걸 승인하지 않게 여기에 적어요
    dday:
      pastDeadline && status !== 'PUBLISHED'
        ? '마감'
        : formatDeadline(competition.applicationEndAt, now),
    status,
    statusTone: closed ? 'CLOSED' : status,
    statusLabel: closed ? '마감' : PUBLICATION_LABEL[status],
    actions: actionsOf(status),
  };
}
