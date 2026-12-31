// 팀 초대 링크 읽기
// 백엔드가 발급하는 모양: https://invite.dev.giut.store/teams/{teamId}/invite#token=...
// 토큰을 #(해시) 뒤에 두는 건 서버 로그나 리퍼러에 남지 않게 하려는 거예요

export const INVITE_WEB_HOST = 'invite.dev.giut.store';
export const TEAM_INVITE_HOSTS = [INVITE_WEB_HOST] as const;

export type TeamInvite = {
  teamId: number;
  token: string;
};

// React Native의 기본 URL은 https가 아닌 주소나 해시를 제대로 읽지 못해서, 직접 나눠 읽어요
// [scheme://host][/path][?query][#hash]
const URL_PARTS = /^(?:([a-z][a-z0-9+.-]*):\/\/([^/?#]*))?(\/[^?#]*)?(?:\?([^#]*))?(?:#(.*))?$/i;
const INVITE_PATH = /^\/teams\/(\d+)\/invite\/?$/;

function readParam(query: string | undefined, name: string): string | null {
  if (!query) return null;
  for (const pair of query.split('&')) {
    const [key, ...rest] = pair.split('=');
    if (key !== name) continue;
    try {
      return decodeURIComponent(rest.join('=').replace(/\+/g, ' '));
    } catch {
      return null;
    }
  }
  return null;
}

function toTeamId(value: string): number | null {
  const teamId = Number(value);
  return Number.isSafeInteger(teamId) && teamId > 0 ? teamId : null;
}

type AppLink = { path: string; query?: string; hash?: string };

// 우리 링크(안내 페이지 주소, 앱 주소, 앱 안 경로)를 나눠요. 다른 곳의 링크면 null
// 프로필 공유 링크(profileShareLink.ts)도 함께 써요
export function splitAppLink(value: string): AppLink | null {
  const parts = URL_PARTS.exec(value.trim());
  if (!parts) return null;
  const [, scheme, host, path = '/', query, hash] = parts;

  if (scheme !== undefined) {
    const isInviteHost =
      scheme.toLowerCase() === 'https' &&
      (TEAM_INVITE_HOSTS as readonly string[]).includes(host.toLowerCase());
    const isAppScheme = scheme.toLowerCase() === 'giutclient';
    if (!isInviteHost && !isAppScheme) return null;
  }
  return { path, query, hash };
}

// 해시에 있는 토큰을 먼저 읽고, 없으면 쿼리에서 읽어요
export function readLinkToken({ query, hash }: AppLink): string | null {
  return (readParam(hash, 'token') ?? readParam(query, 'token'))?.trim() || null;
}

// 앱이 받은 링크(전체 주소 또는 앱 안 경로)에서 팀 ID와 토큰을 꺼내요. 초대 링크가 아니면 null
// - https://invite.dev.giut.store/teams/16/invite#token=abc
// - /teams/16/invite?token=abc (해시가 쿼리로 바뀌어 들어온 경우)
export function parseTeamInviteUrl(value: string): TeamInvite | null {
  const link = splitAppLink(value);
  if (!link) return null;

  const match = INVITE_PATH.exec(link.path);
  if (!match) return null;

  const teamId = toTeamId(match[1]);
  const token = readLinkToken(link);
  if (teamId === null || !token) return null;
  return { teamId, token };
}

// 앱 안에서 초대 화면으로 가는 경로. 토큰은 해시 대신 쿼리로 넘겨요
// +native-intent는 문자열 경로를 돌려줘야 해서 문자열로 만들어요
export function toTeamInviteScreenPath({ teamId, token }: TeamInvite) {
  return `/team-invite?teamId=${teamId}&token=${encodeURIComponent(token)}`;
}

// router.replace, Redirect에 넘길 때 쓰는 모양
export function toTeamInviteHref({ teamId, token }: TeamInvite) {
  return { pathname: '/team-invite', params: { teamId: String(teamId), token } } as const;
}

// 로그인 전에 링크를 열었을 때, 로그인한 뒤 초대 화면으로 이어가려고 잠깐 기억해요
// 앱을 완전히 끄면 사라져요
let pendingInvite: TeamInvite | null = null;

export function setPendingTeamInvite(invite: TeamInvite | null) {
  pendingInvite = invite;
}

export function getPendingTeamInvite() {
  return pendingInvite;
}
