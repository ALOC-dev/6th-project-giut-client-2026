import type { PortfolioItem } from '../profile/types';

// 내 포트폴리오 전체 목록 조회 응답 (GET /api/users/me/portfolio-items)
// 공개 여부와 관계없이 모든 항목이 최신 등록순으로 와요
export type PortfolioItemListResponse = {
  portfolioItems: PortfolioItem[];
};

// 공개 포트폴리오 목록 설정 응답 (PUT /api/users/me/portfolio-items/showcase)
// portfolioItems는 공개로 정한 항목들이에요 (숨긴 항목은 없어요)
export type PortfolioShowcaseResponse = {
  portfolioItems: PortfolioItem[];
  representativePortfolioItemId: number | null;
};

// 대표 포트폴리오 지정 응답 (PATCH /api/users/me/portfolio-items/{id}/representative)
export type RepresentativePortfolioResponse = {
  portfolioItemId: number;
  representative: boolean;
};
