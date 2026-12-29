import type { AdminCompetition } from '@/api/admin/adminCompetitionTypes';

import {
  formatApplicationPeriod,
  formatDeadline,
  toAdminContestRow,
  toKstDate,
  toTabFilter,
} from '../adminContestModel';

const competition = (overrides: Partial<AdminCompetition> = {}): AdminCompetition => ({
  id: 214,
  title: '2026 청년 정책 아이디어 공모전',
  activityType: 'COMPETITION',
  activityTypeName: '공모전',
  category: 'PLANNING_IDEA',
  hostOrganization: 'OO재단',
  targetParticipants: null,
  summary: null,
  prizeInfo: null,
  totalPrizeAmount: null,
  applicationStartAt: '2026-11-20T00:00:00Z',
  applicationEndAt: '2026-12-19T14:59:00Z',
  publicationStatus: 'DRAFT',
  verificationStatus: 'MANUAL_REVIEW_PENDING',
  verifiedAt: null,
  registrationSource: 'AI',
  submittedByUserId: null,
  submissionSourceUrl: null,
  urls: [],
  isForEnrolledOnly: null,
  isTeam: null,
  participationType: null,
  ...overrides,
});

const NOW = new Date(2026, 11, 3, 15, 0); // 2026-12-03 15:00 (기기 시간)

describe('toKstDate', () => {
  it('UTC 시각을 한국 날짜로 바꿔요', () => {
    expect(toKstDate('2026-12-19T15:30:00Z')).toBe('2026-12-20');
  });

  it('비었거나 잘못된 값이면 null이에요', () => {
    expect(toKstDate(null)).toBeNull();
    expect(toKstDate('not-a-date')).toBeNull();
  });
});

describe('formatApplicationPeriod', () => {
  it('시작과 마감(요일)을 보여줘요', () => {
    expect(formatApplicationPeriod('2026-11-20T00:00:00Z', '2026-12-19T14:59:00Z')).toBe(
      '11.20 – 12.19 (토)',
    );
  });

  it('마감일이 없으면 마감일 없음이라고 보여줘요', () => {
    expect(formatApplicationPeriod('2026-11-20T00:00:00Z', null)).toBe('11.20 – 마감일 없음');
  });

  it('시작일이 없으면 마감만 보여줘요', () => {
    expect(formatApplicationPeriod(null, '2026-12-19T14:59:00Z')).toBe('12.19 (토)');
  });
});

describe('formatDeadline', () => {
  it('남은 날을 D-n으로 보여줘요', () => {
    expect(formatDeadline('2026-12-19T14:59:00Z', NOW)).toBe('D-16');
  });

  it('오늘 마감이면 D-DAY, 지났으면 적지 않아요', () => {
    expect(formatDeadline('2026-12-03T14:00:00Z', NOW)).toBe('D-DAY');
    expect(formatDeadline('2026-12-01T00:00:00Z', NOW)).toBeNull();
  });

  it('마감일이 없으면 null이에요', () => {
    expect(formatDeadline(null, NOW)).toBeNull();
  });
});

describe('toAdminContestRow', () => {
  it('검토 대기 공모전은 검토하기 버튼을 둬요', () => {
    expect(toAdminContestRow(competition(), NOW)).toEqual({
      id: 214,
      title: '2026 청년 정책 아이디어 공모전',
      subtitle: 'OO재단 · #214',
      activityLabel: '공모전',
      categoryLabel: '기획/아이디어',
      period: '11.20 – 12.19 (토)',
      dday: 'D-16',
      status: 'DRAFT',
      statusTone: 'DRAFT',
      statusLabel: '검토 대기',
      actions: ['review'],
    });
  });

  it('게시 중은 수정·삭제, 반려는 삭제, 삭제된 공모전은 버튼이 없어요', () => {
    expect(toAdminContestRow(competition({ publicationStatus: 'PUBLISHED' }), NOW).actions).toEqual(
      ['edit', 'archive'],
    );
    expect(toAdminContestRow(competition({ publicationStatus: 'REJECTED' }), NOW).actions).toEqual([
      'archive',
    ]);
    expect(toAdminContestRow(competition({ publicationStatus: 'ARCHIVED' }), NOW).actions).toEqual(
      [],
    );
  });

  it('게시 중이어도 접수 기간이 지났으면 마감으로 보여줘요', () => {
    const closed = toAdminContestRow(
      competition({ publicationStatus: 'PUBLISHED', applicationEndAt: '2026-12-01T00:00:00Z' }),
      NOW,
    );
    expect(closed).toMatchObject({
      status: 'PUBLISHED',
      statusTone: 'CLOSED',
      statusLabel: '마감',
      actions: ['edit', 'archive'],
    });

    const open = toAdminContestRow(competition({ publicationStatus: 'PUBLISHED' }), NOW);
    expect(open).toMatchObject({ statusTone: 'PUBLISHED', statusLabel: '게시 중' });
  });

  it('마감이 지난 검토 대기 공모전은 접수 기간 칸에 마감을 적어요', () => {
    const past = '2026-12-01T00:00:00Z';
    expect(
      toAdminContestRow(competition({ publicationStatus: 'DRAFT', applicationEndAt: past }), NOW)
        .dday,
    ).toBe('마감');
    expect(
      toAdminContestRow(
        competition({ publicationStatus: 'PUBLISHED', applicationEndAt: past }),
        NOW,
      ).dday,
    ).toBeNull();
  });

  it('마감일이 없는 게시 중 공모전은 게시 중 그대로예요', () => {
    const row = toAdminContestRow(
      competition({ publicationStatus: 'PUBLISHED', applicationEndAt: null }),
      NOW,
    );
    expect(row.statusLabel).toBe('게시 중');
  });

  it('주최 기관이 없으면 번호만, 활동 유형이 없으면 서버 이름을 써요', () => {
    const row = toAdminContestRow(
      competition({ hostOrganization: ' ', activityType: null, activityTypeName: null }),
      NOW,
    );
    expect(row.subtitle).toBe('#214');
    expect(row.activityLabel).toBe('-');
  });
});

describe('toTabFilter', () => {
  it('게시 중은 마감 안 된 것만, 마감은 게시 중이면서 마감된 것만 받아요', () => {
    expect(toTabFilter('PUBLISHED')).toEqual({ publicationStatus: 'PUBLISHED', closed: false });
    expect(toTabFilter('CLOSED')).toEqual({ publicationStatus: 'PUBLISHED', closed: true });
  });

  it('나머지 탭은 게시 상태로만 거르고, 전체는 조건이 없어요', () => {
    expect(toTabFilter('ALL')).toEqual({});
    expect(toTabFilter('DRAFT')).toEqual({ publicationStatus: 'DRAFT' });
    expect(toTabFilter('ARCHIVED')).toEqual({ publicationStatus: 'ARCHIVED' });
  });
});
