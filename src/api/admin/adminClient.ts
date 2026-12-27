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
adminClient.interceptors.response.use(undefined, (error: unknown) => {
  if (isAxiosError(error) && error.response?.status === 401 && getAdminSession()) {
    clearAdminSession();
    queryClient.removeQueries({ queryKey: ADMIN_QUERY_ROOT });
  }
  return Promise.reject(error);
});
