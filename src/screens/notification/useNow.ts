import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

// 지금 시각. '5분 전' 같은 글자와 오늘/어제 묶음이 화면을 켜 둔 동안에도 맞도록 1분마다 다시 그려요
// (앱이 뒤에 있으면 타이머가 멈출 수 있어서 앱으로 돌아올 때도 새로 받아요)
export function useNow(intervalMs = 60 * 1000) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = setInterval(refresh, intervalMs);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });

    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [intervalMs]);

  return now;
}
