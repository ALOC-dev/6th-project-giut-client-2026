import type { IngestionFailure } from '@/api/admin/adminIngestionApi';

import {
  formatRawPayload,
  formatReceivedAt,
  getRangeStart,
  toIngestionFailureRow,
  toSafeUrl,
} from '../ingestionFailureModel';

const failure = (overrides: Partial<IngestionFailure> = {}): IngestionFailure => ({
  id: 901,
  batchId: 'b-20261203-01',
  itemIndex: 3,
  failureType: 'INVALID_FIELD',
  errorMessage: 'applicationEndAt가 비어 있어요.',
  title: '캠퍼스 사진 공모전',
  primaryUrl: 'https://example.com/contest/8812',
  rawPayload: '{"title":"캠퍼스 사진 공모전","applicationEndAt":null}',
  receivedAt: '2026-12-03T00:14:00Z',
  ...overrides,
});

describe('getRangeStart', () => {
  // 한국 시간 12월 27일 23:30
  const now = new Date('2026-12-27T14:30:00Z');

  it('오늘은 한국 시간 오늘 자정부터예요', () => {
    expect(getRangeStart(1, now)).toBe('2026-12-26T15:00:00.000Z');
  });

  it('7일은 오늘을 포함해 6일 전 자정부터예요', () => {
    expect(getRangeStart(7, now)).toBe('2026-12-20T15:00:00.000Z');
  });

  it('한국 시간으로 날짜가 바뀐 직후도 그날 자정부터 세요', () => {
    // 한국 시간 12월 28일 00:10
    expect(getRangeStart(1, new Date('2026-12-27T15:10:00Z'))).toBe('2026-12-27T15:00:00.000Z');
  });
});

describe('formatReceivedAt', () => {
  it('한국 시간 월.일 시:분으로 보여줘요', () => {
    expect(formatReceivedAt('2026-12-03T00:14:00Z')).toBe('12.03 09:14');
  });

  it('읽을 수 없는 시각은 대시로 보여줘요', () => {
    expect(formatReceivedAt('nope')).toBe('—');
  });
});

describe('formatRawPayload', () => {
  it('JSON은 들여쓰기해서 보여줘요', () => {
    expect(formatRawPayload('{"a":1}')).toBe('{\n  "a": 1\n}');
  });

  it('JSON이 아니면 받은 그대로 보여줘요', () => {
    expect(formatRawPayload('"title: 청소년 과학 탐구대회')).toBe('"title: 청소년 과학 탐구대회');
  });

  it('원본이 없으면 안내 문구를 보여줘요', () => {
    expect(formatRawPayload(null)).toBe('받은 원본이 없어요.');
  });
});

describe('toSafeUrl', () => {
  it('http(s) 주소만 링크로 써요', () => {
    expect(toSafeUrl(' https://example.com/a ')).toBe('https://example.com/a');
    expect(toSafeUrl('javascript:alert(1)')).toBeNull();
    expect(toSafeUrl('example.com')).toBeNull();
    expect(toSafeUrl(null)).toBeNull();
  });
});

describe('toIngestionFailureRow', () => {
  it('표에 보여줄 값으로 바꿔요', () => {
    expect(toIngestionFailureRow(failure())).toMatchObject({
      id: 901,
      receivedAt: '12.03 09:14',
      batch: 'b-20261203-01 · 3',
      title: '캠퍼스 사진 공모전',
      titleMissing: false,
      url: 'https://example.com/contest/8812',
      urlLabel: 'example.com/contest/8812',
      typeLabel: '항목 오류',
      message: 'applicationEndAt가 비어 있어요.',
    });
  });

  it('제목과 링크가 없으면 안내 문구를 쓰고 링크를 숨겨요', () => {
    const row = toIngestionFailureRow(
      failure({ failureType: 'INVALID_FORMAT', title: null, primaryUrl: null }),
    );
    expect(row.title).toBe('제목을 읽지 못했어요');
    expect(row.titleMissing).toBe(true);
    expect(row.url).toBeNull();
    expect(row.typeLabel).toBe('형식 오류');
  });
});
