import { apiClient } from '../client';

import type { PortfolioItemListResponse } from './types';

const MY_PORTFOLIO_ITEMS_PATH = '/api/users/me/portfolio-items';

// 내 포트폴리오 전체 목록. 숨긴 항목(showcaseOrder가 null)도 포함돼요
export async function getMyPortfolioItems() {
  const response = await apiClient.get<PortfolioItemListResponse>(MY_PORTFOLIO_ITEMS_PATH);
  return response.data.portfolioItems;
}
