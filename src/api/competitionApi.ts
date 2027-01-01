import type {
  ActivityType,
  Category,
  Contest,
  ContestStatus,
  ParticipationFilter,
} from '@/screens/contests/contest';
import type { ContestDetailView, ParticipationType } from '@/screens/contests/contestDetail';

import { apiClient } from './client';
import { emitCompetitionChange } from './competitionEvents';
import { emitScrapChange } from './scrapEvents';
import { getApiErrorStatus } from './errors';

export const COMPETITION_PAGE_SIZE = 20;

// 스크랩 목록은 서버가 한 번에 최대 20개까지 줘요
export const SCRAP_PAGE_SIZE = 20;
// 추천 공모전 한 페이지 (서버 기본값 10, 최대 20)
export const RECOMMENDED_PAGE_SIZE = 10;

export type CompetitionSort = 'DEADLINE' | 'LATEST' | 'VIEWS' | 'SCRAPS';

export type CompetitionListParams = {
  page?: number;
  size?: number;
  keyword?: string;
  category?: Category;
  status?: ContestStatus;
  activityType?: ActivityType;
  sort?: CompetitionSort;
  from?: string;
  to?: string;
  participation?: ParticipationFilter;
  signal?: AbortSignal;
};

type PublicCompetitionResponse = {
  id: number;
  title: string;
  activityType: ActivityType;
  category: Category;
  hostOrganization: string;
  applicationStartAt: string | null;
  applicationEndAt: string | null;
  recruitmentStatus: ContestStatus;
  viewCount: number;
  scrapCount: number;
  scrapped: boolean;
  teamCount: number;
  participationType: CompetitionParticipationType | null;
};

type CompetitionParticipationType = 'INDIVIDUAL' | 'TEAM' | 'BOTH';

const PARTICIPATION_TYPE: Record<CompetitionParticipationType, ParticipationType> = {
  INDIVIDUAL: 'individual',
  TEAM: 'team',
  BOTH: 'both',
};

type CompetitionUrlType = 'RECRUITMENT' | 'OFFICIAL' | 'SOURCE_ORIGINAL';

type CompetitionUrlResponse = {
  id: number;
  type: CompetitionUrlType;
  url: string;
  primary: boolean;
};

type PublicCompetitionDetailResponse = PublicCompetitionResponse & {
  targetParticipants: string | null;
  summary: string | null;
  prizeInfo: string | null;
  urls: CompetitionUrlResponse[] | null;
};

type PublicCompetitionListResponse = {
  competitions: PublicCompetitionResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
};

export type CompetitionPage = {
  contests: Contest[];
  scrappedIds: string[];
  page: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
};

const pad = (value: number) => String(value).padStart(2, '0');

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

const toDate = (dateTime: string | null) => {
  if (!dateTime) return null;
  const time = new Date(dateTime).getTime();
  if (Number.isNaN(time)) return null;
  const kst = new Date(time + KST_OFFSET_MS);
  return `${kst.getUTCFullYear()}-${pad(kst.getUTCMonth() + 1)}-${pad(kst.getUTCDate())}`;
};

export function toContest(response: PublicCompetitionResponse): Contest {
  return {
    id: String(response.id),
    org: response.hostOrganization,
    title: response.title,
    deadline: toDate(response.applicationEndAt),
    category: response.category,
    activityType: response.activityType,
    status: response.recruitmentStatus,
    teamCount: response.teamCount,
    views: response.viewCount,
    scraps: response.scrapCount,
    activityFrom: toDate(response.applicationStartAt),
    activityTo: toDate(response.applicationEndAt),
  };
}

const URL_PRIORITY: CompetitionUrlType[] = ['RECRUITMENT', 'OFFICIAL', 'SOURCE_ORIGINAL'];

const pickSourceUrl = (urls: CompetitionUrlResponse[] | null) => {
  const candidates = (urls ?? []).filter((item) => item.url);
  const primary = candidates.find((item) => item.primary);
  if (primary) return primary.url;
  for (const type of URL_PRIORITY) {
    const found = candidates.find((item) => item.type === type);
    if (found) return found.url;
  }
  return '';
};

const toHostName = (url: string) =>
  url.match(/^https?:\/\/([^/?#:]+)/i)?.[1]?.replace(/^www\./i, '') ?? '';

// AI로 등록한 공모전은 참여 대상이 문장이 아니라 코드로 와요
const TARGET_LABELS = new Map([
  ['UNIV_ONLY', ['대학생']],
  ['ALL', ['대학생', '일반인']],
  ['NONE', ['대학생 참여 불가']],
]);

// 관리자가 직접 쓴 문장('전국 대학생')은 그대로 보여줘요
const toTargets = (targetParticipants: string | null) => {
  const target = targetParticipants?.trim();
  if (!target) return [];
  return TARGET_LABELS.get(target) ?? [target];
};

export type CompetitionDetail = {
  contest: ContestDetailView;
  scrapped: boolean;
};

export function toContestDetail(response: PublicCompetitionDetailResponse): CompetitionDetail {
  const sourceUrl = pickSourceUrl(response.urls);
  const contest = toContest(response);
  return {
    contest: {
      ...contest,
      applyFrom: contest.activityFrom ?? undefined,
      participationType: response.participationType
        ? PARTICIPATION_TYPE[response.participationType]
        : undefined,
      targets: toTargets(response.targetParticipants),
      benefit: response.prizeInfo?.trim() ?? '',
      sourceUrl,
      sourceName: toHostName(sourceUrl),
      description: response.summary?.trim() ?? '',
    },
    scrapped: response.scrapped,
  };
}

export async function getCompetitionDetail(competitionId: string, signal?: AbortSignal) {
  const response = await apiClient.get<PublicCompetitionDetailResponse>(
    `/api/competitions/${competitionId}`,
    { signal },
  );
  const detail = toContestDetail(response.data);
  emitCompetitionChange(competitionId, {
    scrapped: detail.scrapped,
    views: detail.contest.views,
    scraps: detail.contest.scraps,
  });
  return detail;
}

/** 공모전 접수 마감 시각과 제목. 공모전이 지워져 서버에 없으면 found가 false예요. */
export type CompetitionSchedule = { competitionId: number } & (
  | {
      found: true;
      applicationEndAt: string | null;
      deadline: string | null; // 한국 날짜 'YYYY-MM-DD' (공모전 카드의 deadline과 같아요)
      title: string;
    }
  | { found: false }
);

export async function getCompetitionSchedule(
  competitionId: number,
  signal?: AbortSignal,
): Promise<CompetitionSchedule> {
  try {
    const response = await apiClient.get<PublicCompetitionDetailResponse>(
      `/api/competitions/${competitionId}`,
      { signal },
    );
    return {
      competitionId,
      found: true,
      applicationEndAt: response.data.applicationEndAt,
      deadline: toDate(response.data.applicationEndAt),
      title: response.data.title,
    };
  } catch (error) {
    if (getApiErrorStatus(error) === 404) return { competitionId, found: false };
    throw error;
  }
}

type CompetitionScrapResponse = {
  competitionId: number;
  scrapped: boolean;
};

export async function setCompetitionScrap(
  competitionId: string,
  scrapped: boolean,
): Promise<boolean> {
  const url = `/api/competitions/${competitionId}/scrap`;
  const response = scrapped
    ? await apiClient.post<CompetitionScrapResponse>(url)
    : await apiClient.delete<CompetitionScrapResponse>(url);
  emitCompetitionChange(competitionId, { scrapped: response.data.scrapped });
  emitScrapChange('competition');
  return response.data.scrapped;
}

const toCompetitionPage = (data: PublicCompetitionListResponse): CompetitionPage => ({
  contests: data.competitions.map(toContest),
  scrappedIds: data.competitions
    .filter((competition) => competition.scrapped)
    .map((competition) => String(competition.id)),
  page: data.page,
  totalElements: data.totalElements,
  totalPages: data.totalPages,
  hasNext: data.hasNext,
});

export async function getCompetitions({
  page = 0,
  size = COMPETITION_PAGE_SIZE,
  signal,
  ...params
}: CompetitionListParams = {}): Promise<CompetitionPage> {
  const response = await apiClient.get<PublicCompetitionListResponse>('/api/competitions', {
    params: { page, size, ...params },
    signal,
  });
  return toCompetitionPage(response.data);
}

// 내가 스크랩한 공모전 (최근 스크랩 순). 모집이 끝난 공모전도 들어 있어요
export async function getMyCompetitionScraps({
  page = 0,
  size = SCRAP_PAGE_SIZE,
  signal,
}: { page?: number; size?: number; signal?: AbortSignal } = {}): Promise<CompetitionPage> {
  const response = await apiClient.get<PublicCompetitionListResponse>(
    '/api/competitions/scraps/me',
    { params: { page, size }, signal },
  );
  return toCompetitionPage(response.data);
}

// 내 관심 분야의 공모전 추천 (조회수 순, 마감 제외)
// 고른 관심 분야가 없거나 프로필이 없으면 전체 공모전에서 추천하고, 관심 분야 공모전이 적어도 다른 분야로 채우지 않아요
export async function getRecommendedCompetitions({
  page = 0,
  size = RECOMMENDED_PAGE_SIZE,
  signal,
}: { page?: number; size?: number; signal?: AbortSignal } = {}): Promise<CompetitionPage> {
  const response = await apiClient.get<PublicCompetitionListResponse>(
    '/api/competitions/recommended',
    { params: { page, size }, signal },
  );
  return toCompetitionPage(response.data);
}

// 인기 공모전 상위 5개 (조회수와 스크랩 수 점수 순, 서버가 10분마다 갱신)
export async function getTopCompetitions(signal?: AbortSignal) {
  const response = await apiClient.get<PublicCompetitionResponse[]>('/api/competitions/top5', {
    signal,
  });
  return response.data.map(toContest);
}

export type ClosingSoonParams = {
  page?: number;
  size?: number;
  category?: Category;
  signal?: AbortSignal;
};

// 마감 임박 공모전
// 모집 중이고 지금부터 7일 안에 마감되는 공모전을 마감이 가까운 순서로 줘요 (달력상 이번 주가 아니에요)
export async function getClosingSoonCompetitions({
  page = 0,
  size = COMPETITION_PAGE_SIZE,
  signal,
  ...params
}: ClosingSoonParams = {}): Promise<CompetitionPage> {
  const response = await apiClient.get<PublicCompetitionListResponse>(
    '/api/competitions/closing-soon',
    { params: { page, size, ...params }, signal },
  );
  return toCompetitionPage(response.data);
}
