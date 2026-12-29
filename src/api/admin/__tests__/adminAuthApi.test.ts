import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';

import { getAdminLoginErrorMessage, NotAdminError } from '../adminAuthApi';
import {
  clearAdminSession,
  getAdminSession,
  saveAdminSession,
  subscribeAdminSession,
} from '../adminSession';

function httpError(status: number, headers: Record<string, string> = {}) {
  const response = {
    status,
    statusText: '',
    headers: new AxiosHeaders(headers),
    config: { headers: new AxiosHeaders() },
    data: { code: status, message: 'error', success: false },
  } as AxiosResponse;
  return new AxiosError('error', String(status), response.config, null, response);
}

describe('getAdminLoginErrorMessage', () => {
  it('관리자가 아닌 계정은 관리자 전용이라고 알려요', () => {
    expect(getAdminLoginErrorMessage(new NotAdminError())).toBe(
      '관리자 계정으로만 들어올 수 있어요.',
    );
  });

  it('잘못된 이메일이나 비밀번호는 다시 확인하라고 알려요', () => {
    expect(getAdminLoginErrorMessage(httpError(400))).toBe(
      '이메일 또는 비밀번호를 다시 확인해주세요.',
    );
  });

  it('여러 번 실패하면 Retry-After를 분으로 올림해 알려요', () => {
    expect(getAdminLoginErrorMessage(httpError(429, { 'retry-after': '61' }))).toBe(
      '로그인을 여러 번 실패했어요. 2분 뒤에 다시 시도해주세요.',
    );
  });

  it('Retry-After를 읽을 수 없으면 30분으로 알려요', () => {
    expect(getAdminLoginErrorMessage(httpError(429))).toBe(
      '로그인을 여러 번 실패했어요. 30분 뒤에 다시 시도해주세요.',
    );
  });

  it('응답이 없으면 인터넷 연결을 확인하라고 알려요', () => {
    expect(getAdminLoginErrorMessage(new AxiosError('Network Error'))).toBe(
      '인터넷 연결을 확인하고 다시 시도해주세요.',
    );
  });

  it('서버 오류는 잠시 후 다시 시도하라고 알려요', () => {
    expect(getAdminLoginErrorMessage(httpError(500))).toBe('잠시 후 다시 시도해주세요.');
  });
});

describe('adminSession', () => {
  const session = {
    id: 1,
    email: 'admin@example.com',
    nickname: '운영 관리자',
    accessToken: 'access',
  };

  afterEach(() => clearAdminSession());

  it('저장하고 지우면 구독자에게 알려요', () => {
    const listener = jest.fn();
    const unsubscribe = subscribeAdminSession(listener);

    saveAdminSession(session);
    expect(getAdminSession()).toEqual(session);

    clearAdminSession();
    expect(getAdminSession()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
  });
});

describe('adminSession 브라우저 저장소', () => {
  const store = new Map<string, string>();
  const setItem = (key: string, value: string) => void store.set(key, value);
  const fakeStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem,
    removeItem: (key: string) => void store.delete(key),
  };
  const globalWithWindow = globalThis as { window?: unknown };
  let originalWindow: unknown;

  beforeEach(() => {
    store.clear();
    fakeStorage.setItem = setItem;
    originalWindow = globalWithWindow.window;
    globalWithWindow.window = { localStorage: fakeStorage };
  });
  afterEach(() => {
    globalWithWindow.window = originalWindow;
  });

  function loadSessionModule(): typeof import('../adminSession') {
    let loaded!: typeof import('../adminSession');
    jest.isolateModules(() => {
      loaded = jest.requireActual('../adminSession');
    });
    return loaded;
  }

  it('예전에 저장된 refreshToken은 로그인을 유지한 채 지워요', () => {
    store.set(
      'giut.admin.session',
      JSON.stringify({
        id: 1,
        email: 'admin@example.com',
        nickname: '운영 관리자',
        accessToken: 'access',
        refreshToken: 'old-refresh',
      }),
    );

    const { getAdminSession: read } = loadSessionModule();

    expect(read()?.accessToken).toBe('access');
    expect(store.get('giut.admin.session')).not.toContain('refreshToken');
  });

  it('저장소에 쓰지 못해도 멈추지 않고 이 탭에서는 로그인이 유지돼요', () => {
    fakeStorage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    const { saveAdminSession: save, getAdminSession: read } = loadSessionModule();
    const session = { id: 1, email: 'a@b.c', nickname: '관리자', accessToken: 'access' };

    expect(() => save(session)).not.toThrow();
    expect(read()).toEqual(session);
  });
});
