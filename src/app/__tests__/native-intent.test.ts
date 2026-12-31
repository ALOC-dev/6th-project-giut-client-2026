import { getPendingLink, setPendingLink } from '@/utils/pendingLink';

import { redirectSystemPath } from '../+native-intent';

const open = (path: string) => redirectSystemPath({ path, initial: true });

beforeEach(() => setPendingLink(null));

describe('redirectSystemPath', () => {
  it('프로필 공유 링크를 공유 카드 화면으로 보내고 기억해요', () => {
    expect(open('giutclient:///profiles/share#token=a%2Fb')).toBe('/profile-share?token=a%2Fb');
    expect(getPendingLink()).toEqual({ kind: 'profileShare', token: 'a/b' });
  });

  it('팀 초대 링크는 그대로 초대 화면으로 보내요', () => {
    expect(open('https://invite.dev.giut.store/teams/16/invite#token=abc')).toBe(
      '/team-invite?teamId=16&token=abc',
    );
    expect(getPendingLink()).toEqual({
      kind: 'teamInvite',
      invite: { teamId: 16, token: 'abc' },
    });
  });

  it('다른 주소는 바꾸지 않아요', () => {
    expect(open('/contest/3')).toBe('/contest/3');
    expect(open('giutclient:///profile-share?token=abc')).toBe(
      'giutclient:///profile-share?token=abc',
    );
    expect(getPendingLink()).toBeNull();
  });
});
