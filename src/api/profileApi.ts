import type { MyProfile } from '@/screens/mypage/myProfile';
import type { PublicProfileDetail } from '@/screens/user-profile/publicProfile';

import { apiClient } from './client';

export async function fetchMyProfile() {
  const { data } = await apiClient.get<MyProfile>('/api/userprofile/me/profile');
  return data;
}

export async function fetchPublicProfile(userId: number) {
  const { data } = await apiClient.get<PublicProfileDetail>(`/api/profile/${userId}`);
  return data;
}
