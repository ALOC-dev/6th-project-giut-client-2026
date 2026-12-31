import { setPendingLink } from '@/utils/pendingLink';
import { parseTeamInviteUrl, toTeamInviteScreenPath } from '@/utils/teamInviteLink';

export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  // 팀 초대 링크: #token은 앱 경로로 넘어가며 사라질 수 있어서, 여기서 읽어 쿼리로 바꿔요
  // 로그인 전이면 로그인한 뒤 초대 화면으로 이어가려고 기억해둬요
  const invite = parseTeamInviteUrl(path);
  if (invite) {
    setPendingLink({ kind: 'teamInvite', invite });
    return toTeamInviteScreenPath(invite);
  }

  try {
    const url = new URL(path, 'giutclient://app');
    if (url.protocol === 'giutclient:' && url.pathname === '/oauth') {
      return null;
    }
  } catch {
    return path;
  }

  return path;
}
