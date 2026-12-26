import { AxiosError, AxiosHeaders } from 'axios';

import { getImageUploadErrorText } from '../uploadErrors';
import { ImageTooLargeError, ImageUploadFailedError } from '../uploadImage';

jest.mock('expo-image-manipulator', () => ({ SaveFormat: {}, ImageManipulator: {} }));
jest.mock('expo-file-system', () => ({ UploadType: {}, File: jest.fn() }));

// 서버가 status와 헤더를 담아 보낸 에러를 만들어요
function apiError(status: number, headers: Record<string, string> = {}) {
  return new AxiosError('error', String(status), undefined, undefined, {
    status,
    statusText: '',
    data: {},
    headers,
    config: { headers: new AxiosHeaders() },
  });
}

describe('getImageUploadErrorText', () => {
  it('tells when the daily limit is used up and when it can be tried again', () => {
    expect(getImageUploadErrorText(apiError(429, { 'retry-after': '7200' }))).toEqual({
      title: '사진을 더 올릴 수 없어요',
      message: '하루에 올릴 수 있는 사진 수를 다 썼어요. 2시간 뒤에 다시 시도해 주세요',
    });
  });

  it('rounds the wait up to minutes when it is shorter than an hour', () => {
    expect(getImageUploadErrorText(apiError(429, { 'retry-after': '61' })).message).toContain(
      '2분 뒤',
    );
  });

  it('rounds the wait up to hours', () => {
    expect(getImageUploadErrorText(apiError(429, { 'retry-after': '3601' })).message).toContain(
      '2시간 뒤',
    );
  });

  it('does not show a wait time when the server does not send one', () => {
    expect(getImageUploadErrorText(apiError(429)).message).toBe(
      '하루에 올릴 수 있는 사진 수를 다 썼어요. 나중에 다시 시도해 주세요',
    );
  });

  it('tells when uploading is not set up on the server', () => {
    expect(getImageUploadErrorText(apiError(503)).title).toBe('지금은 사진을 올릴 수 없어요');
  });

  it('asks for another photo when it is too large', () => {
    expect(getImageUploadErrorText(new ImageTooLargeError())).toEqual({
      title: '사진이 너무 커요',
      message: '다른 사진을 골라 주세요',
    });
  });

  it('uses the general text for S3 and network failures', () => {
    const general = { title: '사진을 올리지 못했어요', message: '잠시 후 다시 시도해 주세요' };
    expect(getImageUploadErrorText(new ImageUploadFailedError(403))).toEqual(general);
    expect(getImageUploadErrorText(new Error('Network Error'))).toEqual(general);
  });
});
