import type { AxiosError, InternalAxiosRequestConfig } from 'axios';

import { requestTokenRefreshOnce } from '@/auth/authApi';
import {
  clearAuthTokens,
  getAccessToken,
  getAuthSessionVersion,
  getRefreshToken,
  saveRefreshedTokens,
  type AuthTokens,
} from '@/auth/tokenStorage';

import { addAuthExpiredHandler, setAuthExpiredHandler } from '../client';

type RequestHandler = (config: InternalAxiosRequestConfig) => Promise<InternalAxiosRequestConfig>;
type ResponseErrorHandler = (error: AxiosError) => Promise<unknown>;

jest.mock('axios', () => {
  const actualAxios = jest.requireActual('axios');
  const requestHandlers: RequestHandler[] = [];
  const responseErrorHandlers: ResponseErrorHandler[] = [];
  const client = {
    interceptors: {
      request: {
        use: jest.fn((handler: RequestHandler) => requestHandlers.push(handler)),
      },
      response: {
        use: jest.fn(
          (_successHandler: (response: unknown) => unknown, errorHandler: ResponseErrorHandler) =>
            responseErrorHandlers.push(errorHandler),
        ),
      },
    },
    request: jest.fn(),
  };

  return {
    ...actualAxios,
    create: jest.fn(() => client),
    __testClient: client,
    __testRequestHandlers: requestHandlers,
    __testResponseErrorHandlers: responseErrorHandlers,
  };
});

jest.mock('@/auth/authApi', () => ({
  requestTokenRefreshOnce: jest.fn(),
}));

jest.mock('@/auth/tokenStorage', () => ({
  clearAuthTokens: jest.fn(),
  getAccessToken: jest.fn(),
  getAuthSessionVersion: jest.fn(),
  getRefreshToken: jest.fn(),
  saveRefreshedTokens: jest.fn(),
}));

type AxiosTestModule = {
  __testClient: { request: jest.Mock };
  __testRequestHandlers: RequestHandler[];
  __testResponseErrorHandlers: ResponseErrorHandler[];
};

const axiosTestModule = jest.requireMock('axios') as AxiosTestModule;
const testClient = axiosTestModule.__testClient;
const requestHandler = axiosTestModule.__testRequestHandlers[0];
const responseErrorHandler = axiosTestModule.__testResponseErrorHandlers[0];

function unauthorizedError(authorization = 'Bearer expired-access-token') {
  return {
    config: {
      headers: { Authorization: authorization },
    },
    response: { status: 401 },
  } as AxiosError;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(clearAuthTokens).mockResolvedValue();
  jest.mocked(getAuthSessionVersion).mockReturnValue(7);
  setAuthExpiredHandler(null);
});

describe('authenticated API client', () => {
  it('adds the stored access token to requests', async () => {
    jest.mocked(getAccessToken).mockResolvedValue('stored-access-token');

    const config = await requestHandler({ headers: {} } as InternalAxiosRequestConfig);

    expect(config.headers.get('Authorization')).toBe('Bearer stored-access-token');
  });

  it('refreshes once and retries concurrent unauthorized requests', async () => {
    jest.mocked(getAccessToken).mockResolvedValue('expired-access-token');
    jest.mocked(getRefreshToken).mockResolvedValue('stored-refresh-token');

    let resolveRefresh!: (tokens: AuthTokens) => void;
    jest
      .mocked(requestTokenRefreshOnce)
      .mockReturnValue(new Promise((resolve) => (resolveRefresh = resolve)));
    testClient.request.mockResolvedValue({ status: 200 });

    const firstRetry = responseErrorHandler(unauthorizedError());
    const secondRetry = responseErrorHandler(unauthorizedError());
    await Promise.resolve();
    await Promise.resolve();
    resolveRefresh({ accessToken: 'new-access-token', refreshToken: 'new-refresh-token' });

    await expect(Promise.all([firstRetry, secondRetry])).resolves.toHaveLength(2);
    expect(requestTokenRefreshOnce).toHaveBeenCalledTimes(1);
    expect(saveRefreshedTokens).toHaveBeenCalledWith(
      { accessToken: 'new-access-token', refreshToken: 'new-refresh-token' },
      7,
    );
    expect(testClient.request).toHaveBeenCalledTimes(2);
  });

  it('clears tokens and reports an expired session when refresh is rejected', async () => {
    const onExpired = jest.fn();
    setAuthExpiredHandler(onExpired);
    jest.mocked(getAccessToken).mockResolvedValue('expired-access-token');
    jest.mocked(getRefreshToken).mockResolvedValue('expired-refresh-token');
    jest
      .mocked(requestTokenRefreshOnce)
      .mockRejectedValue({ isAxiosError: true, response: { status: 401 } });

    await expect(responseErrorHandler(unauthorizedError())).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect(clearAuthTokens).toHaveBeenCalledTimes(1);
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('does not expire a newer session when an old refresh is rejected', async () => {
    const onExpired = jest.fn();
    setAuthExpiredHandler(onExpired);
    jest.mocked(getAccessToken).mockResolvedValue('expired-access-token');
    jest.mocked(getRefreshToken).mockResolvedValue('expired-refresh-token');
    jest.mocked(getAuthSessionVersion).mockReturnValueOnce(7).mockReturnValueOnce(8);
    jest
      .mocked(requestTokenRefreshOnce)
      .mockRejectedValue({ isAxiosError: true, response: { status: 401 } });

    await expect(responseErrorHandler(unauthorizedError())).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect(clearAuthTokens).not.toHaveBeenCalled();
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('reports an expired session even when stored token deletion fails', async () => {
    const onExpired = jest.fn();
    setAuthExpiredHandler(onExpired);
    jest.mocked(getAccessToken).mockResolvedValue('expired-access-token');
    jest.mocked(getRefreshToken).mockResolvedValue('expired-refresh-token');
    jest
      .mocked(requestTokenRefreshOnce)
      .mockRejectedValue({ isAxiosError: true, response: { status: 401 } });
    jest.mocked(clearAuthTokens).mockRejectedValue(new Error('SecureStore deletion failed'));

    await expect(responseErrorHandler(unauthorizedError())).rejects.toThrow(
      'SecureStore deletion failed',
    );
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('does not refresh again for a late unauthorized response after session expiry', async () => {
    const onExpired = jest.fn();
    setAuthExpiredHandler(onExpired);
    jest
      .mocked(getAccessToken)
      .mockResolvedValueOnce('expired-access-token')
      .mockResolvedValueOnce(null);
    jest.mocked(getRefreshToken).mockResolvedValue('expired-refresh-token');
    jest
      .mocked(requestTokenRefreshOnce)
      .mockRejectedValue({ isAxiosError: true, response: { status: 401 } });

    await expect(responseErrorHandler(unauthorizedError())).rejects.toMatchObject({
      response: { status: 401 },
    });

    const lateError = unauthorizedError();
    await expect(responseErrorHandler(lateError)).rejects.toBe(lateError);

    expect(requestTokenRefreshOnce).toHaveBeenCalledTimes(1);
    expect(clearAuthTokens).toHaveBeenCalledTimes(1);
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('calls only the most recently added expiry handler and restores the previous one on removal', async () => {
    const outer = jest.fn();
    const inner = jest.fn();
    setAuthExpiredHandler(outer);
    const removeInner = addAuthExpiredHandler(inner);
    jest.mocked(getAccessToken).mockResolvedValue('expired-access-token');
    jest.mocked(getRefreshToken).mockResolvedValue('expired-refresh-token');
    jest
      .mocked(requestTokenRefreshOnce)
      .mockRejectedValue({ isAxiosError: true, response: { status: 401 } });

    await expect(responseErrorHandler(unauthorizedError())).rejects.toBeDefined();
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();

    removeInner();
    await expect(responseErrorHandler(unauthorizedError())).rejects.toBeDefined();
    expect(outer).toHaveBeenCalledTimes(1);
    expect(inner).toHaveBeenCalledTimes(1);
  });

  it('does not log out when saving refreshed tokens fails', async () => {
    const onExpired = jest.fn();
    setAuthExpiredHandler(onExpired);
    jest.mocked(getAccessToken).mockResolvedValue('expired-access-token');
    jest.mocked(getRefreshToken).mockResolvedValue('stored-refresh-token');
    jest
      .mocked(requestTokenRefreshOnce)
      .mockResolvedValue({ accessToken: 'new-access-token', refreshToken: 'new-refresh-token' });
    jest.mocked(saveRefreshedTokens).mockRejectedValueOnce(new Error('SecureStore failed'));
    testClient.request.mockResolvedValue({ status: 200 });

    await expect(responseErrorHandler(unauthorizedError())).rejects.toThrow('SecureStore failed');
    expect(clearAuthTokens).not.toHaveBeenCalled();
    expect(onExpired).not.toHaveBeenCalled();

    await expect(responseErrorHandler(unauthorizedError())).resolves.toEqual({ status: 200 });
    expect(requestTokenRefreshOnce).toHaveBeenCalledTimes(2);
  });

  it('does not retry a request more than once', async () => {
    const error = unauthorizedError();
    (error.config as InternalAxiosRequestConfig & { _retry: boolean })._retry = true;

    await expect(responseErrorHandler(error)).rejects.toBe(error);
    expect(requestTokenRefreshOnce).not.toHaveBeenCalled();
    expect(testClient.request).not.toHaveBeenCalled();
  });
});
