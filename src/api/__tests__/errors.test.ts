import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';

import { getApiErrorMessage, getApiErrorStatus } from '../errors';

function axiosErrorWith(data: unknown, status = 400) {
  const config = { headers: new AxiosHeaders() };
  const response: AxiosResponse = { data, status, statusText: '', headers: {}, config };
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, null, response);
}

describe('getApiErrorMessage', () => {
  it('returns the message from the server error body', () => {
    const error = axiosErrorWith({ code: 400, message: '요청 값 또는 형식 오류', success: false });

    expect(getApiErrorMessage(error)).toBe('요청 값 또는 형식 오류');
  });

  it('returns null when there is no server response', () => {
    const error = new AxiosError('Network Error', 'ERR_NETWORK');

    expect(getApiErrorMessage(error)).toBeNull();
  });

  it('returns null when the body has no usable message', () => {
    expect(getApiErrorMessage(axiosErrorWith('Internal Server Error', 500))).toBeNull();
    expect(getApiErrorMessage(axiosErrorWith({ code: 400, success: false }))).toBeNull();
    expect(getApiErrorMessage(axiosErrorWith({ message: '   ' }))).toBeNull();
  });

  it('returns null for server errors (5xx) even when the body has a message', () => {
    expect(
      getApiErrorMessage(
        axiosErrorWith({ code: 500, message: 'Internal Server Error', success: false }, 500),
      ),
    ).toBeNull();
    expect(getApiErrorMessage(axiosErrorWith({ message: 'Bad Gateway' }, 502))).toBeNull();
  });

  it('returns null for errors that are not from axios', () => {
    expect(getApiErrorMessage(new Error('boom'))).toBeNull();
    expect(getApiErrorMessage(undefined)).toBeNull();
  });
});

describe('getApiErrorStatus', () => {
  it('returns the status code of the server response', () => {
    expect(getApiErrorStatus(axiosErrorWith({ code: 409 }, 409))).toBe(409);
  });

  it('returns null when there is no server response', () => {
    expect(getApiErrorStatus(new AxiosError('Network Error', 'ERR_NETWORK'))).toBeNull();
  });

  it('returns null for errors that are not from axios', () => {
    expect(getApiErrorStatus(new Error('boom'))).toBeNull();
  });
});
