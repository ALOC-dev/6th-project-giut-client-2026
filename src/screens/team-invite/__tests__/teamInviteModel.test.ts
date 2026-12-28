import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';

import {
  formatInviteExpiry,
  getInviteAcceptErrorMessage,
  toInvitePreviewUnavailable,
} from '../teamInviteModel';

function httpError(status: number, message = 'error') {
  const response = {
    status,
    statusText: '',
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
    data: { code: status, message, success: false },
  } as AxiosResponse;
  return new AxiosError('error', String(status), response.config, null, response);
}

describe('toInvitePreviewUnavailable', () => {
  it('상태 코드마다 안내와 다음 행동을 정해요', () => {
    expect(toInvitePreviewUnavailable(httpError(409)).action).toBe('home');
    expect(toInvitePreviewUnavailable(httpError(403))).toMatchObject({
      title: '학교 인증이 필요해요',
      action: 'verify',
    });
    expect(toInvitePreviewUnavailable(httpError(404)).action).toBe('home');
    expect(toInvitePreviewUnavailable(httpError(400)).action).toBe('home');
  });

  it('서버 오류나 연결 문제는 다시 시도하게 해요', () => {
    expect(toInvitePreviewUnavailable(httpError(500, 'Internal Server Error'))).toMatchObject({
      body: '잠시 후 다시 시도해주세요.',
      action: 'retry',
    });
    expect(toInvitePreviewUnavailable(new AxiosError('Network Error'))).toMatchObject({
      body: '인터넷 연결을 확인하고 다시 시도해주세요.',
      action: 'retry',
    });
  });
});

describe('getInviteAcceptErrorMessage', () => {
  it('합류 실패 이유를 알려요', () => {
    expect(getInviteAcceptErrorMessage(httpError(409))).toContain('합류할 수 없어요');
    expect(getInviteAcceptErrorMessage(httpError(400))).toBe(
      '이 분야는 지금 모집하지 않아요. 팀장에게 확인해주세요.',
    );
    expect(getInviteAcceptErrorMessage(httpError(500, 'Internal Server Error'))).toBe(
      '잠시 후 다시 시도해주세요.',
    );
  });
});

describe('formatInviteExpiry', () => {
  const now = new Date('2026-12-27T00:00:00Z').getTime();

  it('남은 시간을 시간·분으로 알려요', () => {
    expect(formatInviteExpiry('2026-12-27T23:30:00Z', now)).toBe('23시간 뒤 만료돼요');
    expect(formatInviteExpiry('2026-12-27T00:05:30Z', now)).toBe('5분 뒤 만료돼요');
    expect(formatInviteExpiry('2026-12-27T00:00:20Z', now)).toBe('1분 뒤 만료돼요');
  });

  it('지났으면 만료됐다고 알려요', () => {
    expect(formatInviteExpiry('2026-12-26T23:59:00Z', now)).toBe('만료된 링크예요');
  });
});
