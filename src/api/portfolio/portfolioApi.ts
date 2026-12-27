import { apiClient } from '../client';

import type { PortfolioItem } from '../profile/types';

import type {
  CreatePortfolioItemRequest,
  PortfolioItemListResponse,
  PortfolioShowcaseResponse,
  RepresentativePortfolioResponse,
  UpdatePortfolioItemRequest,
} from './types';

const MY_PORTFOLIO_ITEMS_PATH = '/api/users/me/portfolio-items';

// 내 포트폴리오 전체 목록. 숨긴 항목(showcaseOrder가 null)도 포함돼요
export async function getMyPortfolioItems() {
  const response = await apiClient.get<PortfolioItemListResponse>(MY_PORTFOLIO_ITEMS_PATH);
  return response.data.portfolioItems;
}

// 내 포트폴리오 하나. 공개 여부와 관계없이 조회돼요 (없거나 내 것이 아니면 404)
export async function getMyPortfolioItem(portfolioItemId: number) {
  const response = await apiClient.get<PortfolioItem>(
    `${MY_PORTFOLIO_ITEMS_PATH}/${portfolioItemId}`,
  );
  return response.data;
}

// 포트폴리오 하나를 전체 수정해요. 공개 여부와 순서는 바뀌지 않아요
export async function updatePortfolioItem(
  portfolioItemId: number,
  request: UpdatePortfolioItemRequest,
) {
  const response = await apiClient.put<PortfolioItem>(
    `${MY_PORTFOLIO_ITEMS_PATH}/${portfolioItemId}`,
    request,
  );
  return response.data;
}

// 포트폴리오 하나를 지워요. 서버가 남은 항목의 공개 순서를 다시 정리하고,
// 지운 항목이 대표였으면 대표 없는 상태가 돼요
export async function deletePortfolioItem(portfolioItemId: number) {
  await apiClient.delete(`${MY_PORTFOLIO_ITEMS_PATH}/${portfolioItemId}`);
}

// 포트폴리오를 하나 추가해요
// 서버는 새 항목을 공개 목록 1번에 넣고 기존 항목을 뒤로 밀어요. 6번에서 밀려난 항목은 숨김(보관함)이 돼요
export async function createPortfolioItem(request: CreatePortfolioItemRequest) {
  const response = await apiClient.post<PortfolioItem>(MY_PORTFOLIO_ITEMS_PATH, request);
  return response.data;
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
