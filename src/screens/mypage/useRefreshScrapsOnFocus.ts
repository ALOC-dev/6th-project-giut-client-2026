import { useQueryClient } from '@tanstack/react-query';
import { useNavigation } from 'expo-router';
import { useEffect, useRef } from 'react';

import { competitionKeys, subscribeScrapChange, type ScrapTarget } from '@/api';
import { profileKeys } from '@/api/profile';
import { teamKeys } from '@/api/team';

// 스크랩이 바뀌면 기억해 두고, 마이페이지가 다시 보일 때 스크랩 목록과 개수(내 프로필)를 새로 받아요
// 탭 화면은 다른 탭으로 가도 닫히지 않아서, 처음 열 때만 받으면 다른 화면에서 바꾼 스크랩이 안 보여요
// 마이페이지를 보고 있는 동안에는 받지 않아요. 여기서 방금 해제한 카드를 되돌릴 수 있게 남겨 두려는 거예요
export function useRefreshScrapsOnFocus() {
  const queryClient = useQueryClient();
  const navigation = useNavigation();
  const changed = useRef(new Set<ScrapTarget>());

  useEffect(() => subscribeScrapChange((target) => changed.current.add(target)), []);

  useEffect(
    () =>
      navigation.addListener('focus', () => {
        const targets = changed.current;
        if (targets.size === 0) return;
        if (targets.has('competition')) {
          void queryClient.invalidateQueries({ queryKey: competitionKeys.scraps() });
        }
        // 팀 탭을 아직 안 열었으면 표시만 해 두고, 열 때 받아요
        if (targets.has('team')) {
          void queryClient.invalidateQueries({ queryKey: teamKeys.scraps() });
        }
        void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
        targets.clear();
      }),
    [navigation, queryClient],
  );
}
