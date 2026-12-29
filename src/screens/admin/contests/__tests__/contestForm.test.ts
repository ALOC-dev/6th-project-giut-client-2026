import type { AdminCompetition } from '@/api/admin/adminCompetitionTypes';

import {
  emptyContestForm,
  fromKstDateTimeInput,
  isContestFormChanged,
  isContestFormFilled,
  toContestForm,
  toKstDateTimeInput,
  toUpsertRequest,
  validateContestForm,
  type ContestForm,
} from '../contestForm';

const competition: AdminCompetition = {
  id: 214,
  title: '2026 청년 정책 아이디어 공모전',
  activityType: 'COMPETITION',
  activityTypeName: '공모전',
  category: 'PLANNING_IDEA',
  hostOrganization: 'OO재단',
  targetParticipants: '전국 대학(원)생',
  summary: '정책 아이디어를 모집해요.',
  prizeInfo: null,
  totalPrizeAmount: 3000000,
  applicationStartAt: '2026-11-20T00:00:00Z',
  applicationEndAt: '2026-12-19T14:59:00Z',
  publicationStatus: 'DRAFT',
  verificationStatus: 'MANUAL_REVIEW_PENDING',
  verifiedAt: null,
  registrationSource: 'AI',
  submittedByUserId: null,
  submissionSourceUrl: null,
  urls: [
    { id: 1, type: 'RECRUITMENT', url: 'https://example.com/contest/214', primary: true },
    { id: 2, type: 'OFFICIAL', url: 'https://example.com', primary: false },
  ],
  isForEnrolledOnly: null,
  isTeam: null,
  participationType: null,
};

const formOf = (patch: Partial<ContestForm> = {}): ContestForm => ({
  ...toContestForm(competition),
  ...patch,
});

describe('한국 시간 입력값 변환', () => {
  it('서버 시각을 한국 시간 입력값으로 바꿔요', () => {
    expect(toKstDateTimeInput('2026-11-20T00:00:00Z')).toBe('2026-11-20T09:00');
    expect(toKstDateTimeInput('2026-12-19T14:59:00Z')).toBe('2026-12-19T23:59');
    expect(toKstDateTimeInput(null)).toBe('');
  });

  it('한국 시간 입력값을 서버 시각(UTC)으로 바꿔요', () => {
    expect(fromKstDateTimeInput('2026-11-20T09:00')).toBe('2026-11-20T00:00:00Z');
    expect(fromKstDateTimeInput('')).toBeNull();
    expect(fromKstDateTimeInput('2026-11-20')).toBeNull();
  });
});

describe('toContestForm', () => {
  it('서버 값을 폼 값으로 채워요', () => {
    const form = toContestForm(competition);
    expect(form).toMatchObject({
      title: '2026 청년 정책 아이디어 공모전',
      activityType: 'COMPETITION',
      category: 'PLANNING_IDEA',
      hostOrganization: 'OO재단',
      totalPrizeAmount: '3000000',
      applicationStartAt: '2026-11-20T09:00',
      applicationEndAt: '2026-12-19T23:59',
      prizeInfo: '',
    });
    expect(form.links.map(({ type, primary }) => ({ type, primary }))).toEqual([
      { type: 'RECRUITMENT', primary: true },
      { type: 'OFFICIAL', primary: false },
    ]);
  });
});

describe('validateContestForm', () => {
  it('문제가 없으면 오류가 없어요', () => {
    expect(validateContestForm(formOf())).toEqual({});
  });

  it('제목·요약이 비면 알려요', () => {
    expect(validateContestForm(formOf({ title: ' ', summary: '' }))).toEqual({
      title: '제목을 입력해주세요.',
      summary: '요약을 입력해주세요.',
    });
  });

  it('총 상금은 숫자만 받아요', () => {
    expect(validateContestForm(formOf({ totalPrizeAmount: '300만' })).totalPrizeAmount).toBe(
      '총 상금은 숫자만 입력해주세요.',
    );
  });

  it('마감이 시작보다 빠르면 알려요', () => {
    expect(
      validateContestForm(
        formOf({ applicationStartAt: '2026-12-20T09:00', applicationEndAt: '2026-12-19T09:00' }),
      ).period,
    ).toBe('접수 마감이 시작보다 빨라요.');
  });

  it('링크가 하나도 없으면 알려요', () => {
    expect(validateContestForm(formOf({ links: [] })).links).toBe('링크를 하나 이상 넣어주세요.');
  });

  it('등록 화면의 빈 폼은 대표 링크 칸 하나로 시작하고, 꼭 채울 항목을 채워야 저장할 수 있어요', () => {
    const empty = emptyContestForm();
    expect(empty.links).toHaveLength(1);
    expect(empty.links[0].primary).toBe(true);
    expect(isContestFormFilled(empty)).toBe(false);
    expect(
      isContestFormFilled({
        ...empty,
        title: '공모전',
        category: 'PLANNING_IDEA',
        summary: '소개',
        links: [{ ...empty.links[0], url: 'https://example.com' }],
      }),
    ).toBe(true);
  });

  it('링크 주소가 http(s)가 아니거나 대표가 하나가 아니면 알려요', () => {
    const [first, second] = toContestForm(competition).links;
    expect(validateContestForm(formOf({ links: [{ ...first, url: 'example.com' }] })).links).toBe(
      'http:// 또는 https://로 시작하는 주소를 넣어주세요.',
    );
    expect(
      validateContestForm(formOf({ links: [first, { ...second, primary: true }] })).links,
    ).toBe('대표 링크를 하나 골라주세요.');
  });
});

describe('toUpsertRequest', () => {
  it('서버가 받는 모양으로 바꿔요', () => {
    expect(toUpsertRequest(formOf({ hostOrganization: '  ', prizeInfo: '' }), 'DRAFT')).toEqual({
      title: '2026 청년 정책 아이디어 공모전',
      category: 'PLANNING_IDEA',
      activityType: 'COMPETITION',
      hostOrganization: null,
      totalPrizeAmount: 3000000,
      applicationStartAt: '2026-11-20T00:00:00Z',
      applicationEndAt: '2026-12-19T14:59:00Z',
      targetParticipants: '전국 대학(원)생',
      summary: '정책 아이디어를 모집해요.',
      prizeInfo: '',
      publicationStatus: 'DRAFT',
      urls: [
        { type: 'RECRUITMENT', url: 'https://example.com/contest/214', primary: true },
        { type: 'OFFICIAL', url: 'https://example.com', primary: false },
      ],
    });
  });
});

describe('isContestFormChanged', () => {
  it('화면용 링크 key가 달라도 내용이 같으면 바뀌지 않았다고 봐요', () => {
    expect(isContestFormChanged(toContestForm(competition), toContestForm(competition))).toBe(
      false,
    );
  });

  it('내용이 바뀌면 바뀌었다고 봐요', () => {
    const initial = toContestForm(competition);
    expect(isContestFormChanged(initial, { ...initial, title: '새 제목' })).toBe(true);
  });
});
