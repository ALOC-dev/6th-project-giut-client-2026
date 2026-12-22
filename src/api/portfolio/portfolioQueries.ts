import { useQuery } from '@tanstack/react-query';

import { getMyPortfolioItems } from './portfolioApi';

// 저장소에서 포트폴리오 데이터를 찾는 이름표
export const portfolioKeys = {
  all: ['portfolio'] as const,
  mine: () => [...portfolioKeys.all, 'me'] as const,
};

// 내 포트폴리오 전체 목록 (숨긴 항목 포함)
// 마이페이지와 나중에 만들 포트폴리오 편집 화면이 같은 데이터를 함께 써요
export function useMyPortfolioItems() {
  return useQuery({
    queryKey: portfolioKeys.mine(),
    queryFn: getMyPortfolioItems,
  });
}
