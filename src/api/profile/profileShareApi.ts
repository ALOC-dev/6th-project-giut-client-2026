import { apiClient } from '../client';

import type { ProfileShareLink, SharedProfile, SharedProfileTarget } from './types';

const sharedProfilePath = (token: string) => `/api/profile/shares/${encodeURIComponent(token)}`;

// 내 프로필 공유 링크 발급. 부를 때마다 3시간 동안 쓸 수 있는 새 토큰을 줘요
export async function createMyProfileShareLink() {
  const response = await apiClient.post<ProfileShareLink>('/api/users/me/profile-share-links');
  return response.data;
}

// 다른 사용자 프로필 공유 링크 발급. 비공개, 휴식 중인 사용자는 공유할 수 없어요
export async function createUserProfileShareLink(userId: number) {
  const response = await apiClient.post<ProfileShareLink>(
    `/api/users/${userId}/profile-share-links`,
  );
  return response.data;
}

// 공유 프로필 카드. 로그인만 하면 볼 수 있고, 잘못되거나 만료된 토큰은 404예요
export async function getSharedProfile(token: string, signal?: AbortSignal) {
  const response = await apiClient.get<SharedProfile>(sharedProfilePath(token), { signal });
  return response.data;
}

// 공유 링크가 가리키는 사용자. 학교 인증까지 해야 볼 수 있어요
export async function getSharedProfileTarget(token: string) {
  const response = await apiClient.get<SharedProfileTarget>(`${sharedProfilePath(token)}/target`);
  return response.data;
}
