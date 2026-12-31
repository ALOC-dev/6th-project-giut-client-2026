import type { AppNotification } from '../notification';
import {
  getNotificationAction,
  getNotificationTarget,
  toInvitationAnswers,
} from '../notificationTarget';

const notification = (overrides: Partial<AppNotification>): AppNotification => ({
  id: 1,
  type: 'SYSTEM',
  title: '제목',
  body: '',
  actionPath: null,
  payload: {},
  read: false,
  readAt: null,
  createdAt: '2026-12-31T00:00:00Z',
  ...overrides,
});

describe('getNotificationTarget', () => {
  it('opens my team tab for a new applicant', () => {
    expect(
      getNotificationTarget(
        notification({
          type: 'TEAM_APPLICATION_RECEIVED',
          actionPath: '/teams/1',
          payload: { teamId: 1, applicationId: 3 },
        }),
      ),
    ).toEqual({ screen: 'myTeam', teamId: '1' });
  });

  it.each([
    'TEAM_INVITED',
    'TEAM_INVITATION_ACCEPTED',
    'TEAM_INVITATION_REJECTED',
    'TEAM_APPLICATION_ACCEPTED',
    'TEAM_APPLICATION_REJECTED',
  ])('opens the team for %s', (type) => {
    expect(
      getNotificationTarget(notification({ type, actionPath: '/teams/1', payload: { teamId: 1 } })),
    ).toEqual({ screen: 'team', teamId: '1' });
  });

  it('falls back to the server path when the payload has no team', () => {
    expect(
      getNotificationTarget(notification({ type: 'TEAM_INVITED', actionPath: '/teams/4' })),
    ).toEqual({ screen: 'team', teamId: '4' });
  });

  it('opens the contest for a deadline notification', () => {
    expect(
      getNotificationTarget(
        notification({
          type: 'COMPETITION_DEADLINE_SOON',
          actionPath: '/competitions/9',
          payload: { competitionId: 9 },
        }),
      ),
    ).toEqual({ screen: 'contest', contestId: '9' });
  });

  it.each([
    ['/teams/2', { screen: 'team', teamId: '2' }],
    ['/competitions/5/', { screen: 'contest', contestId: '5' }],
    ['/events/1', null],
    ['https://giut.store/teams/2', null],
    [null, null],
  ])('follows only known paths for a notice (%s)', (actionPath, target) => {
    expect(getNotificationTarget(notification({ type: 'SYSTEM', actionPath }))).toEqual(target);
  });

  it('ignores ids that are not positive numbers', () => {
    expect(
      getNotificationTarget(notification({ type: 'TEAM_INVITED', payload: { teamId: 'abc' } })),
    ).toBeNull();
    expect(
      getNotificationTarget(notification({ type: 'TEAM_INVITED', payload: { teamId: '7' } })),
    ).toEqual({ screen: 'team', teamId: '7' });
  });
});

describe('getNotificationAction', () => {
  it('answers an applicant or an invitation with the ids in the payload', () => {
    expect(
      getNotificationAction(
        notification({
          type: 'TEAM_APPLICATION_RECEIVED',
          payload: { teamId: 1, applicationId: 3 },
        }),
      ),
    ).toEqual({ kind: 'application', teamId: 1, applicationId: 3 });
    expect(
      getNotificationAction(
        notification({ type: 'TEAM_INVITED', payload: { teamId: 1, invitationId: 2 } }),
      ),
    ).toEqual({ kind: 'invitation', teamId: 1, invitationId: 2 });
  });

  it.each([
    ['a missing id', { type: 'TEAM_INVITED', payload: { teamId: 1 } }],
    ['a missing team', { type: 'TEAM_APPLICATION_RECEIVED', payload: { applicationId: 3 } }],
    [
      'a notification without buttons',
      { type: 'TEAM_APPLICATION_ACCEPTED', payload: { teamId: 1 } },
    ],
  ])('gives nothing for %s', (_label, overrides) => {
    expect(getNotificationAction(notification(overrides))).toBeNull();
  });
});

describe('toInvitationAnswers', () => {
  const invited = (id: number, invitationId: number) =>
    notification({ id, type: 'TEAM_INVITED', payload: { teamId: 7, invitationId } });

  it('turns each invitation status into the card result', () => {
    const answers = toInvitationAnswers(
      [invited(1, 11), invited(2, 12), invited(3, 13), invited(4, 14), invited(5, 15)],
      [
        { applicationId: 11, status: 'PENDING' },
        { applicationId: 12, status: 'APPROVED' },
        { applicationId: 13, status: 'REJECTED' },
        { applicationId: 14, status: 'CANCELED' },
      ],
    );

    // 대기 중(1)과 목록에 없는 제안(5)은 버튼을 그대로 보여줘요
    expect(answers).toEqual({ 2: 'ACCEPT', 3: 'REJECT', 4: 'UNAVAILABLE' });
  });

  it('leaves other kinds alone', () => {
    const applicant = notification({
      id: 6,
      type: 'TEAM_APPLICATION_RECEIVED',
      payload: { teamId: 7, applicationId: 12 },
    });

    expect(toInvitationAnswers([applicant], [{ applicationId: 12, status: 'REJECTED' }])).toEqual(
      {},
    );
  });
});
