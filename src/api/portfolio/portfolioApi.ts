import { apiClient } from '../client';

import type {
  PortfolioItemListResponse,
  PortfolioShowcaseResponse,
  RepresentativePortfolioResponse,
} from './types';

const MY_PORTFOLIO_ITEMS_PATH = '/api/users/me/portfolio-items';

// 내 포트폴리오 전체 목록. 숨긴 항목(showcaseOrder가 null)도 포함돼요
export async function getMyPortfolioItems() {
  const response = await apiClient.get<PortfolioItemListResponse>(MY_PORTFOLIO_ITEMS_PATH);
  return response.data.portfolioItems;
}

// 공개 프로필에 보일 포트폴리오를 정해요. 보낸 순서대로 보이고, 최대 6개예요
// 목록에서 빠진 항목은 지워지지 않고 숨김(보관함)이 돼요
// 6개 초과, 중복 ID, 내 포트폴리오가 아닌 항목이 있으면 400이에요
export async function updatePortfolioShowcase(portfolioItemIds: number[]) {
  const response = await apiClient.put<PortfolioShowcaseResponse>(
    `${MY_PORTFOLIO_ITEMS_PATH}/showcase`,
    { portfolioItemIds },
  );
  return response.data;
}

// 대표 포트폴리오를 정해요. 공개 중인 항목만 가능하고(숨긴 항목이면 400), 기존 대표는 자동으로 풀려요
export async function setRepresentativePortfolio(portfolioItemId: number) {
  const response = await apiClient.patch<RepresentativePortfolioResponse>(
    `${MY_PORTFOLIO_ITEMS_PATH}/${portfolioItemId}/representative`,
  );
  return response.data;
}
