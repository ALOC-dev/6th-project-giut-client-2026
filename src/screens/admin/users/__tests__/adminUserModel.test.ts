import { AxiosError, AxiosHeaders } from 'axios';

import {
  getChangeDepartmentErrorMessage,
  getRevokeVerificationErrorMessage,
  getUserIdError,
  parseUserId,
} from '../adminUserModel';

const axiosError = (status: number, message?: string) =>
  new AxiosError('fail', 'ERR', undefined, undefined, {
    status,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: message ? { code: status, message, success: false } : {},
  });

describe('parseUserId', () => {
  it('양의 정수만 사용자 번호로 읽어요', () => {
    expect(parseUserId(' 1024 ')).toBe(1024);
    expect(parseUserId('0')).toBeNull();
    expect(parseUserId('-3')).toBeNull();
    expect(parseUserId('12a')).toBeNull();
    expect(parseUserId('1.5')).toBeNull();
    expect(parseUserId('')).toBeNull();
    expect(parseUserId('99999999999999999999')).toBeNull();
  });
});

describe('getUserIdError', () => {
  it('비어 있으면 안내하지 않고, 잘못 적으면 안내해요', () => {
    expect(getUserIdError('')).toBeNull();
    expect(getUserIdError('1024')).toBeNull();
    expect(getUserIdError('abc')).toBe('사용자 번호는 1 이상의 숫자로 적어주세요.');
  });
});

describe('오류 안내', () => {
  it('없는 사용자는 번호를 확인해달라고 해요', () => {
    expect(getChangeDepartmentErrorMessage(axiosError(404))).toBe(
      '이 번호의 사용자 프로필이 없어요. 번호를 확인해주세요.',
    );
    expect(getRevokeVerificationErrorMessage(axiosError(404))).toBe(
      '이 번호의 사용자가 없어요. 번호를 확인해주세요.',
    );
  });

  it('그 밖의 오류는 서버 메시지를 보여줘요', () => {
    expect(getChangeDepartmentErrorMessage(axiosError(400, '지원하지 않는 학과예요'))).toBe(
      '지원하지 않는 학과예요',
    );
  });
});
