import { apiClient } from '../client';

import type { MyProfile, UpdateMyProfileRequest } from './types';

const MY_PROFILE_PATH = '/api/userprofile/me/profile';

// 서버가 응답을 감싸지 않고 바로 줘서 data를 그대로 돌려줘요
export async function getMyProfile() {
  const response = await apiClient.get<MyProfile>(MY_PROFILE_PATH);
  return response.data;
}

// 수정에 성공하면 바뀐 프로필 전체를 돌려줘요
export async function updateMyProfile(request: UpdateMyProfileRequest) {
  const response = await apiClient.put<MyProfile>(MY_PROFILE_PATH, request);
  return response.data;
}
