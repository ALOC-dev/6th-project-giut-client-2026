import {
  getPendingTeamInvite,
  parseTeamInviteUrl,
  setPendingTeamInvite,
  toTeamInviteHref,
  toTeamInviteScreenPath,
} from '../teamInviteLink';

describe('parseTeamInviteUrl', () => {
  it('백엔드가 발급한 링크에서 팀 ID와 해시 토큰을 읽어요', () => {
    expect(
      parseTeamInviteUrl('https://invite.dev.giut.store/teams/16/invite#token=abc.DEF-123'),
    ).toEqual({ teamId: 16, token: 'abc.DEF-123' });
  });

  it('토큰에 /, = 같은 문자가 있거나 인코딩돼 있어도 그대로 읽어요', () => {
    expect(
      parseTeamInviteUrl('https://invite.dev.giut.store/teams/16/invite#token=a/b+c%3D%3D'),
    ).toEqual({ teamId: 16, token: 'a/b c==' });
  });

  it('해시가 쿼리로 바뀐 앱 경로도 읽어요', () => {
    expect(parseTeamInviteUrl('/teams/7/invite?token=xyz')).toEqual({ teamId: 7, token: 'xyz' });
  });

  it('안내 페이지의 "앱에서 열기" 버튼이 만드는 앱 주소도 읽어요', () => {
    expect(parseTeamInviteUrl('giutclient:///teams/16/invite#token=a%2Fb%3D')).toEqual({
      teamId: 16,
      token: 'a/b=',
    });
  });

  it('호스트 대소문자와 끝 슬래시는 신경 쓰지 않아요', () => {
    expect(parseTeamInviteUrl('https://INVITE.dev.giut.store/teams/7/invite/#token=xyz')).toEqual({
      teamId: 7,
      token: 'xyz',
    });
  });

  it('다른 도메인, 다른 경로, 토큰 없는 링크는 초대 링크가 아니에요', () => {
    expect(parseTeamInviteUrl('https://evil.example.com/teams/16/invite#token=abc')).toBeNull();
    expect(parseTeamInviteUrl('http://invite.dev.giut.store/teams/16/invite#token=abc')).toBeNull();
    expect(parseTeamInviteUrl('https://invite.dev.giut.store/teams/16#token=abc')).toBeNull();
    expect(
      parseTeamInviteUrl('https://invite.dev.giut.store/teams/abc/invite#token=abc'),
    ).toBeNull();
    expect(parseTeamInviteUrl('https://invite.dev.giut.store/teams/0/invite#token=abc')).toBeNull();
    expect(parseTeamInviteUrl('https://invite.dev.giut.store/teams/16/invite')).toBeNull();
    expect(parseTeamInviteUrl('https://invite.dev.giut.store/teams/16/invite#token=')).toBeNull();
    expect(parseTeamInviteUrl('/oauth?code=1')).toBeNull();
  });
});

describe('초대 화면 경로', () => {
  it('토큰을 쿼리로 넘기고 인코딩해요', () => {
    expect(toTeamInviteScreenPath({ teamId: 16, token: 'a/b c' })).toBe(
      '/team-invite?teamId=16&token=a%2Fb%20c',
    );
    expect(toTeamInviteHref({ teamId: 16, token: 'a/b c' })).toEqual({
      pathname: '/team-invite',
      params: { teamId: '16', token: 'a/b c' },
    });
  });
});

describe('로그인 후 이어갈 초대', () => {
  afterEach(() => setPendingTeamInvite(null));

  it('기억했다가 비울 수 있어요', () => {
    setPendingTeamInvite({ teamId: 1, token: 't' });
    expect(getPendingTeamInvite()).toEqual({ teamId: 1, token: 't' });
    setPendingTeamInvite(null);
    expect(getPendingTeamInvite()).toBeNull();
  });
});
