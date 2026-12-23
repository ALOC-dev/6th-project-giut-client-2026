import { QueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

const MAX_QUERY_RETRIES = 2;

// 다시 보내도 결과가 같은 요청은 다시 시도하지 않아요
// - 4xx: 요청이 잘못됐거나 권한이 없어요. 401은 apiClient가 토큰을 새로 받아 이미 한 번 다시 보냈어요
// - 네트워크 끊김, 시간 초과, 5xx: 잠깐 문제일 수 있어서 최대 2번 다시 보내요
export function shouldRetryQuery(failureCount: number, error: unknown) {
  if (failureCount >= MAX_QUERY_RETRIES) return false;
  if (!isAxiosError(error)) return false;

  const status = error.response?.status;
  return status === undefined || status >= 500;
}

// 앱 전체가 함께 쓰는 서버 데이터 저장소
// 화면 밖(로그인 직후 처리 등)에서도 비울 수 있게 하나만 만들어 내보내요
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: shouldRetryQuery,
    },
    mutations: {
      // 저장 요청은 두 번 반영될 수 있어서 다시 보내지 않아요
      retry: false,
    },
  },
});

// 로그인한 사람이 바뀔 때 이전 사람의 데이터가 보이지 않게 저장소를 비워요
export function clearQueryCache() {
  queryClient.clear();
}
