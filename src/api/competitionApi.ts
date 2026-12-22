import type { ActivityType, Category, Contest, ContestStatus } from '@/screens/contests/contest';

import { apiClient } from './client';

export const COMPETITION_PAGE_SIZE = 20;

export type CompetitionSort = 'DEADLINE' | 'LATEST' | 'VIEWS' | 'SCRAPS';

export type CompetitionListParams = {
  page?: number;
  size?: number;
  keyword?: string;
  category?: Category;
  status?: ContestStatus;
  activityType?: ActivityType;
  sort?: CompetitionSort;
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
  teamCount: number;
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
  page: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
};

// 서버는 UTC로 보내므로 기기 현지 시간 기준 날짜로 바꿔요 (문자열을 자르면 KST 00~09시가 하루 전으로 보여요)
const pad = (value: number) => String(value).padStart(2, '0');

const toDate = (dateTime: string | null) => {
  if (!dateTime) return null;
  const date = new Date(dateTime);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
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

  return {
    contests: response.data.competitions.map(toContest),
    page: response.data.page,
    totalElements: response.data.totalElements,
    totalPages: response.data.totalPages,
    hasNext: response.data.hasNext,
  };
}
