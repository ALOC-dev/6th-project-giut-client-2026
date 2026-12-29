import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';

import {
  getInviteCopy,
  getInviteErrorMessage,
  toAcceptErrorView,
  toPreviewErrorView,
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

describe('toPreviewErrorView', () => {
  it('상태 코드마다 초대장 모습을 정해요', () => {
    expect(toPreviewErrorView(httpError(409))).toBe('expired');
    expect(toPreviewErrorView(httpError(403))).toBe('verify');
    expect(toPreviewErrorView(httpError(404))).toBe('notFound');
    expect(toPreviewErrorView(httpError(400))).toBe('notFound');
  });

  it('서버 오류나 연결 문제는 다시 시도하게 해요', () => {
    expect(toPreviewErrorView(httpError(500))).toBe('error');
    expect(toPreviewErrorView(new AxiosError('Network Error'))).toBe('error');
  });
});

describe('toAcceptErrorView', () => {
  it('합류할 수 없는 이유에 맞는 모습으로 바꿔요', () => {
    expect(toAcceptErrorView(httpError(409))).toBe('unavailable');
    expect(toAcceptErrorView(httpError(403))).toBe('verify');
    expect(toAcceptErrorView(httpError(404))).toBe('notFound');
    expect(toAcceptErrorView(httpError(400))).toBe('unavailable');
  });

  it('서버 오류는 화면을 바꾸지 않아요', () => {
    expect(toAcceptErrorView(httpError(500))).toBeNull();
    expect(toAcceptErrorView(new AxiosError('Network Error'))).toBeNull();
  });
});

describe('getInviteErrorMessage', () => {
  it('서버 오류와 연결 문제를 나눠서 알려요', () => {
    expect(getInviteErrorMessage(httpError(500, 'Internal Server Error'))).toBe(
      '잠시 후 다시 시도해주세요.',
    );
    expect(getInviteErrorMessage(new AxiosError('Network Error'))).toBe(
      '인터넷 연결을 확인하고 다시 시도해주세요.',
    );
  });
});

describe('getInviteCopy', () => {
  it('팀 이름을 넣어서 초대 문구를 만들어요', () => {
    expect(getInviteCopy('invite', { teamName: '캠퍼스 데이터랩' })).toMatchObject({
      title: '캠퍼스 데이터랩에서\n초대장이 왔어요!',
      primary: '함께하기',
    });
    expect(getInviteCopy('joined', { teamName: '캠퍼스 데이터랩' }).body).toBe(
      '이제 캠퍼스 데이터랩의 팀원이에요.',
    );
  });

  it('다시 시도할 때만 돌아가기 버튼을 하나 더 보여줘요', () => {
    expect(getInviteCopy('error', { errorMessage: '연결 문제' })).toMatchObject({
      body: '연결 문제',
      primary: '다시 시도하기',
      secondary: '돌아가기',
    });
    expect(getInviteCopy('expired').secondary).toBeUndefined();
  });
});
