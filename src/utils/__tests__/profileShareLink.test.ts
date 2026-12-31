import { parseProfileShareUrl, toProfileShareUrl } from '../profileShareLink';
import { parseTeamInviteUrl } from '../teamInviteLink';

describe('toProfileShareUrl', () => {
  it('토큰을 해시에 넣은 안내 페이지 주소를 만들어요', () => {
    expect(toProfileShareUrl('AbC-1_2')).toBe(
      'https://invite.dev.giut.store/profiles/share#token=AbC-1_2',
    );
  });

  it('특수문자가 있는 토큰도 다시 읽으면 그대로예요', () => {
    expect(parseProfileShareUrl(toProfileShareUrl('a/b+c=='))).toBe('a/b+c==');
  });
});

describe('parseProfileShareUrl', () => {
  it('안내 페이지 버튼이 만드는 앱 주소와 앱 안 경로를 읽어요', () => {
    expect(parseProfileShareUrl('giutclient:///profiles/share#token=abc')).toBe('abc');
    expect(parseProfileShareUrl('/profiles/share/?token=abc')).toBe('abc');
  });

  it('다른 도메인, 다른 경로, 토큰 없는 링크는 읽지 않아요', () => {
    expect(parseProfileShareUrl('https://evil.example.com/profiles/share#token=abc')).toBeNull();
    expect(
      parseProfileShareUrl('https://invite.dev.giut.store/teams/16/invite#token=abc'),
    ).toBeNull();
    expect(parseProfileShareUrl('https://invite.dev.giut.store/profiles/share')).toBeNull();
    expect(parseProfileShareUrl('https://invite.dev.giut.store/profiles/share#token=')).toBeNull();
  });

  it('프로필 공유 링크를 팀 초대로 읽지 않아요', () => {
    expect(parseTeamInviteUrl(toProfileShareUrl('abc'))).toBeNull();
  });
});
