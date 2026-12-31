import { apiClient } from '../client';

import type {
  BlockedUserPage,
  BlockStatus,
  CreateProfileReportRequest,
  ProfileReport,
  PublicProfileListParams,
  PublicProfileListResponse,
  RecommendationStatus,
} from './types';

export const PUBLIC_PROFILE_PAGE_SIZE = 20;

export async function getPublicProfiles(
  {
    page = 0,
    size = PUBLIC_PROFILE_PAGE_SIZE,
    grades,
    departments,
    ...filters
  }: PublicProfileListParams,
  signal?: AbortSignal,
) {
  const response = await apiClient.get<PublicProfileListResponse>('/api/profile', {
    params: {
      page,
      size,
      ...filters,
      grade: grades?.length ? grades : undefined,
      department: departments?.length ? departments : undefined,
    },
    paramsSerializer: { indexes: null },
    signal,
  });
  return { ...response.data, profiles: response.data.profiles ?? [] };
}

const recommendationsPath = (userId: number) => `/api/profile/${userId}/recommendations`;

// 추천. 이미 추천했으면 한 번만 세고 지금 상태를 돌려줘요. 요청 본문은 없어요
export async function recommendProfile(userId: number) {
  const response = await apiClient.post<RecommendationStatus>(recommendationsPath(userId));
  return response.data;
}

// 추천 취소. 여러 번 취소해도 괜찮아요
export async function cancelProfileRecommendation(userId: number) {
  const response = await apiClient.delete<RecommendationStatus>(recommendationsPath(userId));
  return response.data;
}

// 차단. 서로의 공개 프로필과 추천에 접근할 수 없게 돼요. 여러 번 보내도 괜찮아요
export async function blockUser(userId: number) {
  const response = await apiClient.post<BlockStatus>(`/api/users/${userId}/block`);
  return response.data;
}

// 차단 해제. 상대도 나를 차단했으면 서로의 프로필은 계속 볼 수 없어요
export async function unblockUser(userId: number) {
  const response = await apiClient.delete<BlockStatus>(`/api/users/${userId}/block`);
  return response.data;
}

// 내가 차단한 사용자 목록. page는 0부터, 한 번에 20명씩 와요
export async function getBlockedUsers(page: number, signal?: AbortSignal) {
  const response = await apiClient.get<
    Omit<BlockedUserPage, 'users'> & { users?: BlockedUserPage['users'] | null }
  >('/api/users/me/blocks', { params: { page }, signal });
  return { ...response.data, users: response.data.users ?? [] };
}

// 신고. 이미 검토 중인 신고가 있으면 사유와 상관없이 409예요
export async function reportProfile(userId: number, request: CreateProfileReportRequest) {
  const response = await apiClient.post<ProfileReport>(`/api/profile/${userId}/reports`, request);
  return response.data;
}
