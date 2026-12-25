import { apiClient } from '../client';

import type { PublicProfileListParams, PublicProfileListResponse } from './types';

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
