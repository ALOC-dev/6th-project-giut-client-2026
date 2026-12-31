import { apiClient } from '../../client';
import {
  getNotifications,
  getUnreadNotificationCount,
  readAllNotifications,
  readNotification,
} from '../notificationApi';
import type { NotificationPage } from '../types';

jest.mock('../../client', () => ({
  apiClient: { get: jest.fn(), patch: jest.fn() },
}));

const mockedGet = apiClient.get as jest.Mock;
const mockedPatch = apiClient.patch as jest.Mock;

const page: NotificationPage = {
  notifications: [
    {
      id: 3,
      type: 'TEAM_INVITED',
      title: 'UX러버 팀이 나를 팀원으로 초대했어요',
      body: '',
      actionPath: '/teams/7',
      payload: { teamId: 7, invitationId: 11 },
      read: false,
      readAt: null,
      createdAt: '2026-12-31T01:00:00Z',
    },
  ],
  nextCursor: 3,
  hasNext: true,
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('notificationApi', () => {
  it('gets the first page without a cursor', async () => {
    mockedGet.mockResolvedValue({ data: page });
    const signal = new AbortController().signal;

    await expect(getNotifications(null, signal)).resolves.toEqual(page);

    expect(mockedGet).toHaveBeenCalledWith('/api/notifications', {
      params: { cursor: undefined, size: 20 },
      signal,
    });
  });

  it('gets the next page from the cursor', async () => {
    mockedGet.mockResolvedValue({ data: page });

    await getNotifications(3);

    expect(mockedGet).toHaveBeenCalledWith('/api/notifications', {
      params: { cursor: 3, size: 20 },
      signal: undefined,
    });
  });

  it.each([
    ['an object', { unreadCount: 4 }, 4],
    ['a plain number', 2, 2],
    ['nothing usable', {}, 0],
  ])('reads the unread count from %s', async (_label, data, count) => {
    mockedGet.mockResolvedValue({ data });

    await expect(getUnreadNotificationCount()).resolves.toBe(count);

    expect(mockedGet).toHaveBeenCalledWith('/api/notifications/unread-count', {
      signal: undefined,
    });
  });

  it('marks one or all notifications read', async () => {
    mockedPatch.mockResolvedValue({ data: {} });

    await readNotification(3);
    await readAllNotifications();

    expect(mockedPatch).toHaveBeenNthCalledWith(1, '/api/notifications/3/read');
    expect(mockedPatch).toHaveBeenNthCalledWith(2, '/api/notifications/read-all');
  });
});
