import { toKoreanIngestionError } from '../ingestionErrorMessage';

describe('toKoreanIngestionError', () => {
  it('항목 검사 오류를 항목마다 한국어 한 줄로 바꿔요', () => {
    expect(
      toKoreanIngestionError(
        'applicationEndAt: must not be null, targetParticipants: must not be null',
      ),
    ).toBe('마감 일시가 비어 있어요.\n참가 대상이 비어 있어요.');
  });

  it('길이 제한과 링크 항목도 바꿔요', () => {
    expect(toKoreanIngestionError('title: size must be between 0 and 200')).toBe(
      '제목은 최대 200자까지예요.',
    );
    expect(toKoreanIngestionError('urls[1].url: must not be blank')).toBe(
      '2번째 링크 주소가 비어 있어요.',
    );
  });

  it('모르는 문구는 항목 이름만 바꾸고, 한국어 문구는 그대로 둬요', () => {
    expect(toKoreanIngestionError('summary: something odd')).toBe('요약: something odd');
    expect(toKoreanIngestionError('이미 다른 공모전에 등록된 공식 URL입니다.')).toBe(
      '이미 다른 공모전에 등록된 공식 URL입니다.',
    );
  });
});
