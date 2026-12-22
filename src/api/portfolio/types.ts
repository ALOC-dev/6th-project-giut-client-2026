import type { PortfolioItem } from '../profile/types';

// 내 포트폴리오 전체 목록 조회 응답 (GET /api/users/me/portfolio-items)
// 공개 여부와 관계없이 모든 항목이 최신 등록순으로 와요
export type PortfolioItemListResponse = {
  portfolioItems: PortfolioItem[];
};
