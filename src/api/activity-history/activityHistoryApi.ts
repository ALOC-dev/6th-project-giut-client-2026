import { apiClient } from '../client';

import type { ActivityHistory } from '../profile/types';

import type { ActivityHistoryListResponse, ActivityHistoryRequest } from './types';

const MY_ACTIVITY_HISTORIES_PATH = '/api/users/me/activity-histories';

// 내 활동 이력 전체 목록
export async function getMyActivityHistories() {
  const response = await apiClient.get<ActivityHistoryListResponse>(MY_ACTIVITY_HISTORIES_PATH);
  return response.data.activityHistories;
}

// 활동 이력을 하나 추가해요
export async function createActivityHistory(request: ActivityHistoryRequest) {
  const response = await apiClient.post<ActivityHistory>(MY_ACTIVITY_HISTORIES_PATH, request);
  return response.data;
}

// 활동 이력 하나를 전체 수정해요
export async function updateActivityHistory(
  activityHistoryId: number,
  request: ActivityHistoryRequest,
) {
  const response = await apiClient.put<ActivityHistory>(
    `${MY_ACTIVITY_HISTORIES_PATH}/${activityHistoryId}`,
    request,
  );
  return response.data;
}

// 활동 이력 하나를 지워요
export async function deleteActivityHistory(activityHistoryId: number) {
  await apiClient.delete(`${MY_ACTIVITY_HISTORIES_PATH}/${activityHistoryId}`);
}
