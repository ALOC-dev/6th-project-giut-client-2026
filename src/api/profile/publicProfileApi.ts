import { apiClient } from '../client';

import type {
  BlockStatus,
  CreateProfileReportRequest,
  ProfileReport,
  RecommendationStatus,
} from './types';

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

// 신고. 이미 검토 중인 신고가 있으면 사유와 상관없이 409예요
export async function reportProfile(userId: number, request: CreateProfileReportRequest) {
  const response = await apiClient.post<ProfileReport>(`/api/profile/${userId}/reports`, request);
  return response.data;
}
