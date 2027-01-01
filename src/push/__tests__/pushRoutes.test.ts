import { toPushData, toPushHref } from '../pushRoutes';

describe('toPushData', () => {
  it('reads the notification id and path the server sends', () => {
    expect(
      toPushData({
        notificationId: 123,
        type: 'TEAM_APPLICATION_RECEIVED',
        actionPath: '/teams/5',
        payload: { teamId: 5 },
      }),
    ).toEqual({ notificationId: 123, actionPath: '/teams/5' });
    expect(toPushData({ notificationId: '45', actionPath: null })).toEqual({
      notificationId: 45,
      actionPath: null,
    });
  });

  it('ignores missing or odd values', () => {
    expect(toPushData(undefined)).toEqual({ notificationId: null, actionPath: null });
    expect(toPushData({ notificationId: 1.5, actionPath: 3 })).toEqual({
      notificationId: null,
      actionPath: null,
    });
  });
});

describe('toPushHref', () => {
  it('opens the matching screen for known paths', () => {
    expect(toPushHref('/teams/5')).toEqual({ pathname: '/team/[id]', params: { id: '5' } });
    expect(toPushHref('/competitions/12/')).toEqual({
      pathname: '/contest/[id]',
      params: { id: '12' },
    });
    expect(toPushHref('/chat-rooms/3?from=push')).toEqual({
      pathname: '/chat/[id]',
      params: { id: '3' },
    });
  });

  it('sends unknown paths to the notification box, and stays put without a path', () => {
    expect(toPushHref('/competitions/extractions/abc')).toBe('/notifications');
    expect(toPushHref('/notices/1')).toBe('/notifications');
    expect(toPushHref(null)).toBeNull();
  });
});
