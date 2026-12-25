import { apiClient } from '../client';

import type { RecommendationStatus } from './types';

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
