import { isAxiosError } from 'axios';

import { getApiErrorStatus } from '../errors';
import { queryClient } from '../queryClient';
import { adminClient } from './adminClient';
import { ADMIN_QUERY_ROOT } from './adminQueryKeys';
import { clearAdminSession, saveAdminSession, type AdminSession } from './adminSession';

export type AdminLoginRequest = {
  email: string;
  password: string;
};

export type AdminLoginResponse = {
  id: number;
  email: string;
  nickname: string;
  role: 'STUDENT' | 'ADMIN';
  accessToken: string;
  refreshToken: string;
  tokenType: string;
};

// 로그인은 됐지만 관리자 계정이 아닐 때
export class NotAdminError extends Error {
  constructor() {
    super('This account is not an admin account.');
    this.name = 'NotAdminError';
  }
}

export async function loginAdmin(request: AdminLoginRequest): Promise<AdminSession> {
  const { data } = await adminClient.post<AdminLoginResponse>('/api/admin/auth/login', request);
  if (data.role !== 'ADMIN') throw new NotAdminError();

  const session: AdminSession = {
    id: data.id,
    email: data.email,
    nickname: data.nickname,
    accessToken: data.accessToken,
    // refreshToken은 저장하지 않아요 (adminSession.ts 참고)
  };
  saveAdminSession(session);
  return session;
}

// 서버 토큰을 무효화하지 못해도(네트워크 끊김 등) 이 브라우저에서는 로그아웃해요
export async function logoutAdmin() {
  try {
    await adminClient.post('/api/auth/logout');
  } catch {
    // 서버 로그아웃 실패는 화면에서 따로 알리지 않아요
  } finally {
    clearAdminSession();
    queryClient.removeQueries({ queryKey: ADMIN_QUERY_ROOT });
  }
}

const DEFAULT_LOCK_SECONDS = 30 * 60;

function getRetryAfterSeconds(error: unknown): number {
  if (!isAxiosError(error)) return DEFAULT_LOCK_SECONDS;
  const header: unknown = error.response?.headers?.['retry-after'];
  const seconds = Number(header);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : DEFAULT_LOCK_SECONDS;
}

export function getAdminLoginErrorMessage(error: unknown): string {
  if (error instanceof NotAdminError) return '관리자 계정으로만 들어올 수 있어요.';

  const status = getApiErrorStatus(error);
  if (status === 429) {
    const minutes = Math.max(1, Math.ceil(getRetryAfterSeconds(error) / 60));
    return `로그인을 여러 번 실패했어요. ${minutes}분 뒤에 다시 시도해주세요.`;
  }
  if (status === 400 || status === 401 || status === 403 || status === 404) {
    return '이메일 또는 비밀번호를 다시 확인해주세요.';
  }
  if (status === null) return '인터넷 연결을 확인하고 다시 시도해주세요.';
  return '잠시 후 다시 시도해주세요.';
}
