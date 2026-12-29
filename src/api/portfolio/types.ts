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

// 포트폴리오 항목 추가 요청 (POST /api/users/me/portfolio-items)
// 응답은 만든 항목(PortfolioItem)이에요
export type CreatePortfolioItemRequest = {
  imageUrls: string[]; // 올린 사진 주소. 최대 3개, 첫 번째가 카드 대표 사진
  title: string; // 서버는 100자까지 받지만 화면에서 40자로 제한해요
  caption: string; // 카드에 보이는 짧은 설명(최대 200자). 설명 앞부분을 잘라 보내요
  projectStartDate: string | null; // 'YYYY-MM-DD'
  projectEndDate: string | null; // 'YYYY-MM-DD'. 진행 중이면 null
  teamSize: number; // 개인이면 1
  roles: string[]; // 세부 역할 코드 1~3개
  markdownContent: string; // API 이름은 markdown이지만 줄글을 그대로 보내요
  skillTagIds: number[]; // 최대 5개
  links: string[]; // http(s) 주소. 최대 5개
};

// 포트폴리오 항목 수정 요청 (PUT /api/users/me/portfolio-items/{id}). 등록과 같은 모양이에요
// 전체를 바꿔서, imageUrls와 links에 기존 값도 함께 보내야 해요 (빠뜨리면 지워져요)
export type UpdatePortfolioItemRequest = CreatePortfolioItemRequest;

// 대표 포트폴리오 지정 응답 (PATCH /api/users/me/portfolio-items/{id}/representative)
export type RepresentativePortfolioResponse = {
  portfolioItemId: number;
  representative: boolean;
};
