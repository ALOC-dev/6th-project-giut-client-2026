import { color } from '@/theme';

import {
  countUnread,
  filterNotifications,
  getNotificationKind,
  groupNotificationsByDay,
  NOTIFICATION_TYPES,
  type AppNotification,
} from '../notification';
import { createNotificationMocks } from '../notificationMocks';

// 2026-12-29 (화) 오후 3시
const BASE = new Date(2026, 11, 29, 15, 0);

const notification = (overrides: Partial<AppNotification>): AppNotification => ({
  id: 1,
  type: 'SYSTEM',
  title: '제목',
  body: '내용',
  actionPath: null,
  payload: {},
  read: false,
  readAt: null,
  createdAt: BASE.toISOString(),
  ...overrides,
});

describe('getNotificationKind', () => {
  it('gives the labels from the design', () => {
    expect(getNotificationKind('TEAM_APPLICATION_RECEIVED').label).toBe('내 팀 지원자');
    expect(getNotificationKind('TEAM_INVITED').label).toBe('팀 초대');
    expect(getNotificationKind('TEAM_APPLICATION_ACCEPTED').label).toBe('팀 지원 수락');
    expect(getNotificationKind('COMPETITION_DEADLINE_SOON').label).toBe('스크랩한 공모전');
  });

  it('shows accept and reject buttons only for applicants and invitations', () => {
    const actionable = NOTIFICATION_TYPES.filter((type) => getNotificationKind(type).actionable);

    expect(actionable).toEqual(['TEAM_INVITED', 'TEAM_APPLICATION_RECEIVED']);
  });

  it('falls back to the notice card for an unknown type', () => {
    const kind = getNotificationKind('COMPETITION_EXTRACTION_FAILED');

    expect(kind).toBe(getNotificationKind('SYSTEM'));
    expect(kind.tone.tint).toBe(color.surfaceMuted);
  });
});

describe('filterNotifications', () => {
  const list = [
    notification({ id: 1, type: 'TEAM_INVITED' }),
    notification({ id: 2, type: 'COMPETITION_DEADLINE_SOON' }),
    notification({ id: 3, type: 'SYSTEM' }),
    notification({ id: 4, type: 'UNKNOWN_TYPE' }),
    notification({ id: 5, type: 'TEAM_APPLICATION_REJECTED' }),
  ];
  const ids = (items: AppNotification[]) => items.map((item) => item.id);

  it('keeps everything on the all tab', () => {
    expect(ids(filterNotifications(list, 'ALL'))).toEqual([1, 2, 3, 4, 5]);
  });

  it('splits team and contest notifications, leaving notices on the all tab only', () => {
    expect(ids(filterNotifications(list, 'TEAM'))).toEqual([1, 5]);
    expect(ids(filterNotifications(list, 'COMPETITION'))).toEqual([2]);
  });
});

describe('countUnread', () => {
  it('counts only unread notifications in the tab', () => {
    const list = [
      notification({ id: 1, type: 'TEAM_INVITED' }),
      notification({ id: 2, type: 'TEAM_APPLICATION_ACCEPTED', read: true }),
      notification({ id: 3, type: 'COMPETITION_DEADLINE_SOON' }),
      notification({ id: 4, type: 'SYSTEM' }),
    ];

    expect(countUnread(list)).toBe(3);
    expect(countUnread(list, 'TEAM')).toBe(1);
    expect(countUnread(list, 'COMPETITION')).toBe(1);
  });
});

describe('createNotificationMocks', () => {
  const mocks = createNotificationMocks(BASE);

  it('makes newest-first notifications from the given time', () => {
    const times = mocks.map((item) => item.createdAt);

    expect(times).toEqual([...times].sort().reverse());
    expect(mocks[0].createdAt).toBe(new Date(2026, 11, 29, 14, 55).toISOString());
  });

  it('has both today and earlier notifications, with all three tabs filled', () => {
    const today = mocks.filter((item) => new Date(item.createdAt).getDate() === 29);

    expect(today.length).toBeGreaterThan(0);
    expect(today.length).toBeLessThan(mocks.length);
    expect(filterNotifications(mocks, 'TEAM').length).toBeGreaterThan(0);
    expect(filterNotifications(mocks, 'COMPETITION').length).toBeGreaterThan(0);
    expect(countUnread(mocks)).toBeGreaterThan(0);
  });

  it('fills the deadline with the date three days later', () => {
    const deadline = mocks.find((item) => item.type === 'COMPETITION_DEADLINE_SOON');

    expect(deadline?.body).toBe('1.1 (금) 마감');
    expect(deadline?.payload.deadline).toBe('2027-01-01');
  });

  it('sets readAt only for read notifications', () => {
    for (const item of mocks) {
      expect(item.readAt === null).toBe(!item.read);
    }
  });
});

describe('groupNotificationsByDay', () => {
  const at = (month: number, day: number, hour: number) =>
    new Date(2026, month - 1, day, hour).toISOString();

  it('groups newest-first notifications by day with today and yesterday titles', () => {
    const list = [
      notification({ id: 1, createdAt: at(12, 29, 14) }),
      notification({ id: 2, createdAt: at(12, 29, 0) }),
      notification({ id: 3, createdAt: at(12, 28, 23) }),
      notification({ id: 4, createdAt: at(12, 26, 9) }),
      notification({ id: 5, createdAt: new Date(2025, 11, 31, 9).toISOString() }),
    ];

    const sections = groupNotificationsByDay(list, BASE);

    expect(sections.map((section) => section.title)).toEqual([
      '오늘',
      '어제',
      '12월 26일',
      '2025년 12월 31일',
    ]);
    expect(sections.map((section) => section.data.map((item) => item.id))).toEqual([
      [1, 2],
      [3],
      [4],
      [5],
    ]);
  });

  it('gives nothing for an empty list', () => {
    expect(groupNotificationsByDay([], BASE)).toEqual([]);
  });
});
