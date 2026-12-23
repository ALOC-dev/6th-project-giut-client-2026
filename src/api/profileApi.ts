import type { PublicProfileDetail } from '@/screens/user-profile/publicProfile';

import { apiClient } from './client';

export async function fetchPublicProfile(userId: number) {
  const { data } = await apiClient.get<PublicProfileDetail>(`/api/profile/${userId}`);
  return data;
}
