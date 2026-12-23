import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';

import { getApiErrorMessage } from '../errors';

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

  it('returns null for errors that are not from axios', () => {
    expect(getApiErrorMessage(new Error('boom'))).toBeNull();
    expect(getApiErrorMessage(undefined)).toBeNull();
  });
});
