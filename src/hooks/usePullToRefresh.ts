import { useRef, useState } from 'react';

// 쿼리의 refetch처럼 결과에 실패 여부를 담아 돌려주는 함수
type Refetch = () => Promise<{ isError: boolean }>;

// 당겨서 새로고침
// 넘긴 요청을 한꺼번에 다시 보내고, 모두 끝나면 로딩 표시를 닫아요
// 하나라도 실패하면 onFail을 불러요. 받아 둔 내용은 그대로 보여요 (쿼리가 실패해도 이전 데이터를 지우지 않아요)
export function usePullToRefresh(refetches: readonly Refetch[], onFail: () => void) {
  const [refreshing, setRefreshing] = useState(false);
  // 새로고침 중에 또 당겨도 요청을 겹쳐 보내지 않아요
  const running = useRef(false);

  const onRefresh = () => {
    if (running.current) return;
    running.current = true;
    setRefreshing(true);
    void Promise.all(refetches.map((refetch) => refetch().catch(() => ({ isError: true }))))
      .then((results) => {
        if (results.some((result) => result.isError)) onFail();
      })
      .finally(() => {
        running.current = false;
        setRefreshing(false);
      });
  };

  return { refreshing, onRefresh };
}
