import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { profileKeys } from '../profile/profileQueries';
import type { PortfolioItem } from '../profile/types';

import {
  createPortfolioItem,
  getMyPortfolioItems,
  setRepresentativePortfolio,
  updatePortfolioShowcase,
} from './portfolioApi';
import type { CreatePortfolioItemRequest } from './types';

// 저장소에서 포트폴리오 데이터를 찾는 이름표
export const portfolioKeys = {
  all: ['portfolio'] as const,
  mine: () => [...portfolioKeys.all, 'me'] as const,
  // 포트폴리오 추가 요청. 편집 화면이 추가가 끝난 걸 알아채는 데 써요
  create: () => [...portfolioKeys.all, 'create'] as const,
};

// 내 포트폴리오 전체 목록 (숨긴 항목 포함)
// 마이페이지와 포트폴리오 편집 화면이 같은 데이터를 함께 써요
export function useMyPortfolioItems() {
  return useQuery({
    queryKey: portfolioKeys.mine(),
    queryFn: getMyPortfolioItems,
  });
}

// 포트폴리오 편집 화면에서 저장할 내용
export type PortfolioShowcaseChange = {
  showcaseIds: number[]; // 공개할 항목 ID. 보여줄 순서대로, 최대 6개
  representativeId: number | null; // 대표로 할 항목. showcaseIds 중 하나거나, 고르지 않았으면 null
};

// 공개 목록은 저장됐는데 대표 지정만 실패했을 때
// 화면에서 "대표 포트폴리오를 바꾸지 못했어요"처럼 따로 안내하려고 나눠요
export class RepresentativeSaveError extends Error {
  constructor(readonly cause: unknown) {
    super('showcase was saved but the representative was not');
    this.name = 'RepresentativeSaveError';
  }
}

// 공개 목록과 대표를 한 번에 저장해요
// 1. 공개 목록을 저장해요 (대표는 공개 중인 항목만 될 수 있어서 먼저 해요)
// 2. 서버가 알려 준 지금 대표와 고른 대표가 다르면 대표를 지정해요
// 성공하면 저장소의 내 포트폴리오를 바로 바꿔서 마이페이지에도 곧바로 보이고,
// 서버 값과 맞추려고 뒤에서 한 번 새로 받아요. 실패해도 일부는 저장됐을 수 있어서 새로 받아요
export function useSavePortfolioShowcase() {
  const queryClient = useQueryClient();

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: portfolioKeys.mine() });
    // 마이페이지의 공개 포트폴리오 수(showcaseCount)가 내 프로필 응답에 들어 있어요
    void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
  };

  return useMutation({
    mutationFn: async ({ showcaseIds, representativeId }: PortfolioShowcaseChange) => {
      const showcase = await updatePortfolioShowcase(showcaseIds);
      if (
        representativeId === null ||
        representativeId === showcase.representativePortfolioItemId
      ) {
        return showcase.representativePortfolioItemId;
      }
      try {
        await setRepresentativePortfolio(representativeId);
      } catch (error) {
        throw new RepresentativeSaveError(error);
      }
      return representativeId;
    },
    onSuccess: (savedRepresentativeId, { showcaseIds }) => {
      queryClient.setQueryData<PortfolioItem[]>(portfolioKeys.mine(), (items) =>
        items?.map((item) => {
          const index = showcaseIds.indexOf(item.id);
          return {
            ...item,
            showcaseOrder: index === -1 ? null : index + 1,
            representative: item.id === savedRepresentativeId,
          };
        }),
      );
      refresh();
    },
    onError: refresh,
  });
}

// 포트폴리오를 하나 추가해요 (포트폴리오 추가 화면)
// 서버가 새 항목을 공개 1번에 넣고, 공개가 6개였으면 6번째 항목을 보관 중으로 밀어내요
// 밀려난 항목이 대표였으면 대표가 풀려요. 대표가 없는 상태도 괜찮아요
// 끝나면 성공이든 실패든 내 포트폴리오와 내 프로필(공개 포트폴리오 수)을 새로 받아요
export function useCreatePortfolioItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: portfolioKeys.create(),
    mutationFn: (request: CreatePortfolioItemRequest) => createPortfolioItem(request),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: portfolioKeys.mine() });
      void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
    },
  });
}
