import { toProfileShareHref } from './profileShareLink';
import { toTeamInviteHref, type TeamInvite } from './teamInviteLink';

// 로그인이나 학교 인증을 마치면 이어서 열 링크. 잠깐 기억하고, 앱을 완전히 끄면 사라져요
// 팀 초대와 프로필 공유가 한 자리를 같이 써서, 항상 마지막에 연 링크로 이어가요
export type PendingLink =
  { kind: 'teamInvite'; invite: TeamInvite } | { kind: 'profileShare'; token: string };

let pendingLink: PendingLink | null = null;

export function setPendingLink(link: PendingLink | null) {
  pendingLink = link;
}

export function getPendingLink() {
  return pendingLink;
}

// router.replace에 넘길 때 쓰는 모양
export function toPendingLinkHref(link: PendingLink) {
  return link.kind === 'teamInvite'
    ? toTeamInviteHref(link.invite)
    : toProfileShareHref(link.token);
}
