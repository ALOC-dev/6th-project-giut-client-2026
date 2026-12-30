import { apiClient } from '../client';

import type { MyInterests } from './types';

const MY_INTERESTS_PATH = '/api/users/me/interests';

// 관심 분야 선택지, 내가 고른 분야, 고를 수 있는 최대 개수
export async function getMyInterests(signal?: AbortSignal) {
  const response = await apiClient.get<MyInterests>(MY_INTERESTS_PATH, { signal });
  return response.data;
}

// 보낸 목록으로 관심 분야를 바꿔요 (빈 배열이면 모두 해제). 기술 스택과 역할은 그대로예요
export async function updateMyInterests(interestTagIds: number[]) {
  const response = await apiClient.put<MyInterests>(MY_INTERESTS_PATH, { interestTagIds });
  return response.data;
}
