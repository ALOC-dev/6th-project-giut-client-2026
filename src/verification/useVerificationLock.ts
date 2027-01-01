import { useQuery } from '@tanstack/react-query';

import { getUniversityVerified } from '@/api/universityEmailApi';

export const verificationKey = ['universityVerification'] as const;

const STALE_TIME = 60_000;

export type VerificationStatus = 'checking' | 'locked' | 'open';

// 학생 인증 상태
// - checking: 처음 확인하는 중이에요. 잠글지 아직 몰라서 잠기는 내용은 기다렸다 보여줘요
// - open: 인증했거나, 확인하지 못했어요 (이미 인증한 사람을 막지 않게 열어 둬요)
export function useVerificationStatus(): VerificationStatus {
  const { data, isLoading, failureCount, errorUpdateCount } = useQuery({
    queryKey: verificationKey,
    queryFn: getUniversityVerified,
    staleTime: STALE_TIME,
  });
  if (data !== undefined) return data ? 'open' : 'locked';
  // 한 번이라도 실패했으면 다시 시도하는 동안 기다리게 하지 않아요. 열어 둔 화면이 로딩으로 돌아가지도 않아요
  return isLoading && failureCount === 0 && errorUpdateCount === 0 ? 'checking' : 'open';
}

// 버튼처럼 잠금 표시만 바꾸는 곳에서 써요. 확인하는 중에는 잠그지 않아요
export function useVerificationLock() {
  return useVerificationStatus() === 'locked';
}
