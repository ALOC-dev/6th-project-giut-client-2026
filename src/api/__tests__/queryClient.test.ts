import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';

import { shouldRetryQuery } from '../queryClient';

function axiosErrorWithStatus(status: number) {
  const config = { headers: new AxiosHeaders() };
  const response: AxiosResponse = { data: {}, status, statusText: '', headers: {}, config };
  return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, null, response);
}

describe('shouldRetryQuery', () => {
  it('retries network errors and server errors', () => {
    expect(shouldRetryQuery(0, new AxiosError('Network Error', 'ERR_NETWORK'))).toBe(true);
    expect(shouldRetryQuery(0, axiosErrorWithStatus(500))).toBe(true);
    expect(shouldRetryQuery(1, axiosErrorWithStatus(503))).toBe(true);
  });

  it('does not retry client errors', () => {
    expect(shouldRetryQuery(0, axiosErrorWithStatus(400))).toBe(false);
    expect(shouldRetryQuery(0, axiosErrorWithStatus(401))).toBe(false);
    expect(shouldRetryQuery(0, axiosErrorWithStatus(404))).toBe(false);
  });

  it('stops after two retries', () => {
    expect(shouldRetryQuery(2, axiosErrorWithStatus(500))).toBe(false);
  });

  it('does not retry errors that are not from requests', () => {
    expect(shouldRetryQuery(0, new Error('parse failed'))).toBe(false);
  });
});
