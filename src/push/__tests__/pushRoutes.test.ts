import { toPushData, toPushHref } from '../pushRoutes';

describe('toPushData', () => {
  it('reads what the server sends', () => {
    expect(
      toPushData({
        notificationId: 123,
        type: 'TEAM_APPLICATION_RECEIVED',
        actionPath: '/teams/5',
        payload: { teamId: 5 },
      }),
    ).toEqual({
      notificationId: 123,
      actionPath: '/teams/5',
      type: 'TEAM_APPLICATION_RECEIVED',
      payload: { teamId: 5 },
    });
    expect(toPushData({ notificationId: '45', actionPath: null })).toEqual({
      notificationId: 45,
      actionPath: null,
      type: null,
      payload: null,
    });
  });

  it('reads a payload sent as text', () => {
    expect(toPushData({ type: 'TEAM_INVITED', payload: '{"teamId":5}' }).payload).toEqual({
      teamId: 5,
    });
    expect(toPushData({ payload: 'not json' }).payload).toBeNull();
  });

  it('ignores missing or odd values', () => {
    const empty = { notificationId: null, actionPath: null, type: null, payload: null };
    expect(toPushData(undefined)).toEqual(empty);
    expect(toPushData({ notificationId: 1.5, actionPath: 3, type: 7, payload: [1] })).toEqual(
      empty,
    );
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
