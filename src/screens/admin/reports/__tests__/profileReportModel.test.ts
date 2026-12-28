import { AxiosError, AxiosHeaders } from 'axios';

import { formatKstFull, formatKstShort } from '../../adminDateTime';
import { toSafeUrl } from '../../adminSafeUrl';
import { getReviewReportErrorMessage, toProfileReportRow } from '../profileReportModel';

const axiosError = (status: number, message?: string) =>
  new AxiosError('fail', 'ERR', undefined, undefined, {
    status,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: message ? { code: status, message, success: false } : {},
  });

describe('toProfileReportRow', () => {
  it('표에 보여줄 값으로 바꿔요', () => {
    expect(
      toProfileReportRow({
        id: 58,
        reporterUserId: 880,
        reportedProfileUserId: 1203,
        reason: 'SPAM_ADVERTISING',
        status: 'PENDING',
        createdAt: '2026-12-03T01:42:00Z',
      }),
    ).toEqual({
      id: 58,
      reportedUser: '사용자 #1203',
      reason: '스팸·광고',
      reporter: '사용자 #880',
      createdAt: '12.03 10:42',
    });
  });
});

describe('관리자 시각 표시', () => {
  it('한국 시간으로 짧게, 길게 보여줘요', () => {
    expect(formatKstShort('2026-12-03T01:42:00Z')).toBe('12.03 10:42');
    expect(formatKstFull('2026-12-03T01:42:00Z')).toBe('2026-12-03 10:42');
  });

  it('시각이 없으면 대시로 보여줘요', () => {
    expect(formatKstFull(null)).toBe('—');
  });
});

describe('getReviewReportErrorMessage', () => {
  it('이미 처리된 신고와 없는 신고를 안내해요', () => {
    expect(getReviewReportErrorMessage(axiosError(409))).toBe(
      '이미 처리된 신고예요. 목록을 새로 불러왔어요.',
    );
    expect(getReviewReportErrorMessage(axiosError(404))).toBe(
      '신고를 찾을 수 없어요. 목록을 새로 고쳐주세요.',
    );
  });

  it('그 밖의 오류는 서버 메시지를 보여줘요', () => {
    expect(getReviewReportErrorMessage(axiosError(400, '메모가 너무 길어요'))).toBe(
      '메모가 너무 길어요',
    );
  });
});

describe('toSafeUrl', () => {
  it('프로필 사진 주소도 http(s)만 써요', () => {
    expect(toSafeUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
    expect(toSafeUrl('data:image/png;base64,AAA')).toBeNull();
  });
});
