import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { markHomeGuideSeen, shouldShowHomeGuide } from './homeGuideStorage';

/** 홈 첫 방문 안내를 띄울지. 이 기기에서 처음 홈을 볼 때만, 홈이 앞에 있을 때 띄워요. */
export function useHomeGuide() {
  const focused = useIsFocused();
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    void shouldShowHomeGuide().then((show) => {
      if (active && show) setPending(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const finish = useCallback(() => {
    setPending(false);
    void markHomeGuideSeen();
  }, []);

  // 홈의 안내 보기 버튼으로 다시 띄워요
  const show = useCallback(() => setPending(true), []);

  return { visible: pending && focused, show, finish };
}
