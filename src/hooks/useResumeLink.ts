import { useEffect, useState } from 'react';

import { getAccessToken } from '@/auth';
import { setPendingLink, type PendingLink } from '@/utils/pendingLink';

// 지금 떠 있는 링크 화면 번호. 다른 링크로 화면이 바뀌면 늘어나요
// 이전 화면이 닫히면서 늦게 끝난 '링크 기억하기'가 새 링크를 덮어쓰지 않게 막아요
let latestScreen = 0;

// 링크로 여는 화면(팀 초대, 프로필 공유)에서 써요
// 화면까지 왔으면 로그인 후 이어가기용으로 기억해둔 링크는 비워요
// 로그인하지 않은 채 화면을 떠나면 (닫기 등) 다시 기억해서, 나중에 로그인하면 이 화면으로 돌아와요
// 처음 받은 링크만 써요. 다른 링크를 열면 key로 화면을 새로 만들어야 해요. 잘못된 링크면 null
export function useResumeLink(initialLink: PendingLink | null) {
  const [link] = useState(initialLink);

  useEffect(() => {
    latestScreen += 1;
    const screen = latestScreen;
    setPendingLink(null);
    return () => {
      if (!link) return;
      void getAccessToken().then((accessToken) => {
        // 그사이 새 링크 화면이 열렸으면 그 링크가 우선이에요
        if (screen !== latestScreen) return;
        setPendingLink(accessToken ? null : link);
      });
    };
  }, [link]);
}
