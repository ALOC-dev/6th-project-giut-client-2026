import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

// 오늘 날짜. 화면을 켜 둔 채 자정을 넘기거나, 다음 날 앱으로 돌아오면 새 날짜로 다시 그려요
// (앱이 뒤에 있으면 타이머가 멈출 수 있어서 앱으로 돌아올 때도 확인해요)
export function useToday() {
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const refresh = () =>
      setToday((current) => {
        const now = new Date();
        return isSameDay(current, now) ? current : now;
      });

    const nextMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    // 자정 직후에 확인해요 (타이머가 조금 일찍 울려도 날짜가 바뀐 뒤이도록 1초 여유)
    const timer = setTimeout(refresh, nextMidnight.getTime() - Date.now() + 1000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });

    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [today]);

  return today;
}
