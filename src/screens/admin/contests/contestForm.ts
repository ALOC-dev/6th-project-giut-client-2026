import type {
  AdminCompetition,
  CompetitionUrlType,
  PublicationStatus,
} from '@/api/admin/adminCompetitionTypes';
import type { UpsertAdminCompetitionRequest } from '@/api/admin/adminCompetitionApi';
import type { ActivityType, Category } from '@/screens/contests/contest';

// 관리자 공모전 입력 폼 (검토 창, 등록·수정 화면이 함께 써요)

export const MAX_CONTEST_LINKS = 10;

export const LINK_TYPE_LABEL: Record<CompetitionUrlType, string> = {
  RECRUITMENT: '모집 공고',
  OFFICIAL: '공식 홈페이지',
  SOURCE_ORIGINAL: '원문 출처',
};

export type ContestFormLink = {
  key: string;
  type: CompetitionUrlType;
  url: string;
  primary: boolean;
};

export type ContestForm = {
  title: string;
  activityType: ActivityType | '';
  category: Category | '';
  hostOrganization: string;
  totalPrizeAmount: string;
  // 'YYYY-MM-DDTHH:mm' (한국 시간, 브라우저 datetime-local 값)
  applicationStartAt: string;
  applicationEndAt: string;
  targetParticipants: string;
  summary: string;
  prizeInfo: string;
  links: ContestFormLink[];
};

export type ContestFormField =
  'title' | 'category' | 'hostOrganization' | 'totalPrizeAmount' | 'period' | 'summary' | 'links';

export type ContestFormErrors = Partial<Record<ContestFormField, string>>;

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const pad = (n: number) => String(n).padStart(2, '0');

// 서버 시각(ISO) → 'YYYY-MM-DDTHH:mm' (한국 시간)
export function toKstDateTimeInput(dateTime: string | null): string {
  if (!dateTime) return '';
  const time = new Date(dateTime).getTime();
  if (Number.isNaN(time)) return '';
  const kst = new Date(time + KST_OFFSET_MS);
  return (
    `${kst.getUTCFullYear()}-${pad(kst.getUTCMonth() + 1)}-${pad(kst.getUTCDate())}` +
    `T${pad(kst.getUTCHours())}:${pad(kst.getUTCMinutes())}`
  );
}

// 'YYYY-MM-DDTHH:mm' (한국 시간) → '2026-11-20T00:00:00Z'. 비었거나 잘못되면 null
export function fromKstDateTimeInput(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const time = new Date(`${value}:00+09:00`).getTime();
  if (Number.isNaN(time)) return null;
  return new Date(time).toISOString().replace('.000Z', 'Z');
}

let linkSeq = 0;
export function newLinkKey() {
  linkSeq += 1;
  return `link-${linkSeq}`;
}

export function emptyContestLink(primary: boolean): ContestFormLink {
  return { key: newLinkKey(), type: 'RECRUITMENT', url: '', primary };
}

// 등록 화면의 처음 값. 대표 링크 칸 하나를 미리 둬요
export function emptyContestForm(): ContestForm {
  return {
    title: '',
    activityType: 'COMPETITION',
    category: '',
    hostOrganization: '',
    totalPrizeAmount: '',
    applicationStartAt: '',
    applicationEndAt: '',
    targetParticipants: '',
    summary: '',
    prizeInfo: '',
    links: [emptyContestLink(true)],
  };
}

// 꼭 채워야 하는 항목(제목, 분야, 요약, 링크 주소 하나)을 채웠는지. 저장 버튼을 켤 때 써요
export function isContestFormFilled(form: ContestForm) {
  return (
    form.title.trim().length > 0 &&
    form.category !== '' &&
    form.summary.trim().length > 0 &&
    form.links.some((link) => link.url.trim().length > 0)
  );
}

export function toContestForm(competition: AdminCompetition): ContestForm {
  return {
    title: competition.title ?? '',
    activityType: competition.activityType ?? '',
    category: competition.category ?? '',
    hostOrganization: competition.hostOrganization ?? '',
    totalPrizeAmount:
      competition.totalPrizeAmount === null ? '' : String(competition.totalPrizeAmount),
    applicationStartAt: toKstDateTimeInput(competition.applicationStartAt),
    applicationEndAt: toKstDateTimeInput(competition.applicationEndAt),
    targetParticipants: competition.targetParticipants ?? '',
    summary: competition.summary ?? '',
    prizeInfo: competition.prizeInfo ?? '',
    links: (competition.urls ?? []).map((url) => ({
      key: newLinkKey(),
      type: url.type,
      url: url.url,
      primary: url.primary,
    })),
  };
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateContestForm(form: ContestForm): ContestFormErrors {
  const errors: ContestFormErrors = {};
  const title = form.title.trim();

  if (!title) errors.title = '제목을 입력해주세요.';
  else if (title.length > 200) errors.title = '제목은 200자까지 쓸 수 있어요.';

  if (!form.category) errors.category = '분야를 골라주세요.';

  if (form.hostOrganization.trim().length > 150) {
    errors.hostOrganization = '주최 기관은 150자까지 쓸 수 있어요.';
  }

  if (form.totalPrizeAmount.trim() && !/^\d+$/.test(form.totalPrizeAmount.trim())) {
    errors.totalPrizeAmount = '총 상금은 숫자만 입력해주세요.';
  }

  const start = form.applicationStartAt ? fromKstDateTimeInput(form.applicationStartAt) : null;
  const end = form.applicationEndAt ? fromKstDateTimeInput(form.applicationEndAt) : null;
  if ((form.applicationStartAt && !start) || (form.applicationEndAt && !end)) {
    errors.period = '접수 기간을 다시 확인해주세요.';
  } else if (start && end && new Date(start) > new Date(end)) {
    errors.period = '접수 마감이 시작보다 빨라요.';
  }

  if (!form.summary.trim()) errors.summary = '요약을 입력해주세요.';

  const links = form.links;
  if (links.length === 0) {
    // 서버는 대표 링크가 정확히 하나여야 받아요
    errors.links = '링크를 하나 이상 넣어주세요.';
  } else if (links.length > MAX_CONTEST_LINKS) {
    errors.links = `링크는 ${MAX_CONTEST_LINKS}개까지 넣을 수 있어요.`;
  } else if (links.some((link) => !isHttpUrl(link.url.trim()))) {
    errors.links = 'http:// 또는 https://로 시작하는 주소를 넣어주세요.';
  } else if (links.filter((link) => link.primary).length !== 1) {
    errors.links = '대표 링크를 하나 골라주세요.';
  }

  return errors;
}

export function hasContestFormErrors(errors: ContestFormErrors) {
  return Object.keys(errors).length > 0;
}

export function toUpsertRequest(
  form: ContestForm,
  publicationStatus: PublicationStatus,
): UpsertAdminCompetitionRequest {
  const text = (value: string) => {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  };
  const prize = form.totalPrizeAmount.trim();

  return {
    title: form.title.trim(),
    // validateContestForm을 통과한 뒤에만 부르기 때문에 분야는 비어 있지 않아요
    category: form.category as Category,
    activityType: form.activityType || null,
    hostOrganization: text(form.hostOrganization),
    totalPrizeAmount: prize ? Number(prize) : null,
    applicationStartAt: fromKstDateTimeInput(form.applicationStartAt),
    applicationEndAt: fromKstDateTimeInput(form.applicationEndAt),
    targetParticipants: text(form.targetParticipants),
    summary: form.summary.trim(),
    // 빈 문자열을 보내야 서버가 시상 내역을 지워요 (null은 기존 값 유지)
    prizeInfo: form.prizeInfo.trim(),
    publicationStatus,
    urls: form.links.map((link) => ({
      type: link.type,
      url: link.url.trim(),
      primary: link.primary,
    })),
  };
}

// 링크의 key처럼 화면에서만 쓰는 값은 빼고 비교해요
export function isContestFormChanged(initial: ContestForm, current: ContestForm) {
  const comparable = (form: ContestForm) =>
    JSON.stringify({
      ...form,
      links: form.links.map(({ type, url, primary }) => ({ type, url: url.trim(), primary })),
    });
  return comparable(initial) !== comparable(current);
}
