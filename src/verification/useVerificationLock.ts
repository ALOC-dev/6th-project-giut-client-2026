import { useQuery } from '@tanstack/react-query';

import { getUniversityVerified } from '@/api/universityEmailApi';

export const verificationKey = ['universityVerification'] as const;

const STALE_TIME = 60_000;

// 학생 인증 전이라 기능을 잠가야 하는지 알려줘요
// 확인하는 중이거나 확인하지 못했으면 잠그지 않아요 (이미 인증한 사람을 막지 않게)
export function useVerificationLock() {
  const { data } = useQuery({
    queryKey: verificationKey,
    queryFn: getUniversityVerified,
    staleTime: STALE_TIME,
  });
  return data === false;
}
