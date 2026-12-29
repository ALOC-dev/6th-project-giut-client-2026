import {
  AxiosError,
  AxiosHeaders,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';

import { adminClient } from '../adminClient';
import { clearAdminSession, getAdminSession, saveAdminSession } from '../adminSession';

type Handler = { rejected: (error: unknown) => Promise<unknown> };
const onResponseError = (adminClient.interceptors.response as unknown as { handlers: Handler[] })
  .handlers[0].rejected;

function unauthorized(sentToken: string) {
  const config = {
    headers: new AxiosHeaders({ Authorization: `Bearer ${sentToken}` }),
  } as InternalAxiosRequestConfig;
  const response = { status: 401, statusText: '', headers: {}, config, data: {} } as AxiosResponse;
  return new AxiosError('401', '401', config, null, response);
}

const session = (accessToken: string) => ({
  id: 1,
  email: 'admin@giut.store',
  nickname: '관리자',
  accessToken,
});

describe('adminClient 401 처리', () => {
  afterEach(() => clearAdminSession());

  it('지금 세션 토큰으로 보낸 요청이 401이면 로그아웃해요', async () => {
    saveAdminSession(session('current'));
    await expect(onResponseError(unauthorized('current'))).rejects.toBeDefined();
    expect(getAdminSession()).toBeNull();
  });

  it('이전 토큰으로 보낸 요청의 401이 늦게 와도 새 세션은 그대로 둬요', async () => {
    saveAdminSession(session('new'));
    await expect(onResponseError(unauthorized('old'))).rejects.toBeDefined();
    expect(getAdminSession()?.accessToken).toBe('new');
  });
});
