import { setPendingLink } from '@/utils/pendingLink';
import { parseProfileShareUrl, toProfileShareScreenPath } from '@/utils/profileShareLink';
import { parseTeamInviteUrl, toTeamInviteScreenPath } from '@/utils/teamInviteLink';

// 카카오 로그인을 마치거나 취소하고 돌아오는 주소 (kakao{앱 키}://oauth?...)
const KAKAO_CALLBACK = /^kakao[0-9a-z]+:\/\/oauth(?:[/?#]|$)/i;

export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  // 결과는 카카오 SDK가 받아요. 화면을 열면 로딩 화면이 쌓여 남을 수 있어서 보던 화면에 그대로 있어요
  if (KAKAO_CALLBACK.test(path)) return null;

  // 팀 초대 링크: #token은 앱 경로로 넘어가며 사라질 수 있어서, 여기서 읽어 쿼리로 바꿔요
  // 로그인 전이면 로그인한 뒤 초대 화면으로 이어가려고 기억해둬요
  const invite = parseTeamInviteUrl(path);
  if (invite) {
    setPendingLink({ kind: 'teamInvite', invite });
    return toTeamInviteScreenPath(invite);
  }

  // 프로필 공유 링크: 웹 안내 페이지의 '기웃 앱에서 열기' 버튼으로 들어와요. 초대 링크와 같은 방식이에요
  const shareToken = parseProfileShareUrl(path);
  if (shareToken) {
    setPendingLink({ kind: 'profileShare', token: shareToken });
    return toProfileShareScreenPath(shareToken);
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
