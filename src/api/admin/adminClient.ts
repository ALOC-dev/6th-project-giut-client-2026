import { create, isAxiosError } from 'axios';

import { API_BASE_URL } from '../config';
import { queryClient } from '../queryClient';
import { ADMIN_QUERY_ROOT } from './adminQueryKeys';
import { clearAdminSession, getAdminSession } from './adminSession';

// 관리자 웹 전용 요청 도구
// 앱의 apiClient는 앱 토큰을 붙이고 학생용 토큰 갱신을 해서, 관리자는 따로 만들어 써요
export const adminClient = create({
  baseURL: API_BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

adminClient.interceptors.request.use((config) => {
  const session = getAdminSession();
  if (session) config.headers.Authorization = `Bearer ${session.accessToken}`;
  return config;
});

// 관리자 토큰은 새로 받을 방법이 없어서, 만료되면(401) 다시 로그인하게 해요
// 요청을 보낸 때의 토큰이 지금 세션 토큰과 같을 때만 지워요
// (다시 로그인한 직후 이전 토큰으로 보낸 요청의 401이 늦게 와도 새 세션은 그대로 둬요)
adminClient.interceptors.response.use(undefined, (error: unknown) => {
  if (!isAxiosError(error) || error.response?.status !== 401) return Promise.reject(error);
  const session = getAdminSession();
  const sentWith = error.config?.headers?.Authorization;
  if (session && sentWith === `Bearer ${session.accessToken}`) {
    clearAdminSession();
    queryClient.removeQueries({ queryKey: ADMIN_QUERY_ROOT });
  }
  return Promise.reject(error);
});
