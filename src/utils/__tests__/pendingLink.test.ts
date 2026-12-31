import { getPendingLink, setPendingLink, toPendingLinkHref } from '../pendingLink';

describe('로그인 후 이어갈 링크', () => {
  afterEach(() => setPendingLink(null));

  it('마지막에 연 링크 하나만 기억하고, 비울 수 있어요', () => {
    setPendingLink({ kind: 'teamInvite', invite: { teamId: 1, token: 't' } });
    setPendingLink({ kind: 'profileShare', token: 'abc' });
    expect(getPendingLink()).toEqual({ kind: 'profileShare', token: 'abc' });
    setPendingLink(null);
    expect(getPendingLink()).toBeNull();
  });

  it('링크 종류에 맞는 화면 경로를 만들어요', () => {
    expect(toPendingLinkHref({ kind: 'teamInvite', invite: { teamId: 16, token: 'a/b' } })).toEqual(
      { pathname: '/team-invite', params: { teamId: '16', token: 'a/b' } },
    );
    expect(toPendingLinkHref({ kind: 'profileShare', token: 'a/b' })).toEqual({
      pathname: '/profile-share',
      params: { token: 'a/b' },
    });
  });
});
