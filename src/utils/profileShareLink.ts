import { INVITE_WEB_HOST, readLinkToken, splitAppLink } from './teamInviteLink';

// 프로필 공유 링크 만들기와 읽기
// 서버는 토큰만 줘서 주소는 앱이 만들어요: https://invite.dev.giut.store/profiles/share#token=...
// 링크를 누르면 웹 안내 페이지가 먼저 열리고, 그 페이지의 버튼이 giutclient:// 주소로 앱을 열어요
// 팀 초대 링크처럼 토큰은 서버 로그에 남지 않게 #(해시) 뒤에 둬요

const SHARE_PATH = '/profiles/share';

export function toProfileShareUrl(token: string) {
  return `https://${INVITE_WEB_HOST}${SHARE_PATH}#token=${encodeURIComponent(token)}`;
}

// 앱이 받은 링크(전체 주소 또는 앱 안 경로)에서 토큰을 꺼내요. 프로필 공유 링크가 아니면 null
export function parseProfileShareUrl(value: string): string | null {
  const link = splitAppLink(value);
  if (!link || link.path.replace(/\/$/, '') !== SHARE_PATH) return null;
  return readLinkToken(link);
}

// router.replace에 넘길 때 쓰는 모양
export function toProfileShareHref(token: string) {
  return { pathname: '/profile-share', params: { token } } as const;
}

// 앱 안에서 공유 카드 화면으로 가는 경로. +native-intent는 문자열 경로를 돌려줘야 해요
export function toProfileShareScreenPath(token: string) {
  return `/profile-share?token=${encodeURIComponent(token)}`;
}
