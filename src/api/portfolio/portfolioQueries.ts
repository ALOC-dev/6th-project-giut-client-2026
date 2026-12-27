import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { profileKeys } from '../profile/profileQueries';
import type { PortfolioItem } from '../profile/types';

import {
  createPortfolioItem,
  deletePortfolioItem,
  getMyPortfolioItem,
  getMyPortfolioItems,
  setRepresentativePortfolio,
  updatePortfolioItem,
  updatePortfolioShowcase,
} from './portfolioApi';
import { placeNewShowcaseItem } from './showcaseOrder';
import type { CreatePortfolioItemRequest, UpdatePortfolioItemRequest } from './types';

// 저장소에서 포트폴리오 데이터를 찾는 이름표
export const portfolioKeys = {
  all: ['portfolio'] as const,
  mine: () => [...portfolioKeys.all, 'me'] as const,
  // 내 포트폴리오 하나. mine() 아래에 있어서 목록을 새로 받을 때 함께 새로 받아요
  mineItem: (portfolioItemId: number) => [...portfolioKeys.mine(), portfolioItemId] as const,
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

// 공개 목록과 대표를 저장해요
// 1. 공개 목록을 저장해요 (대표는 공개 중인 항목만 될 수 있어서 먼저 해요)
// 2. 서버가 알려 준 지금 대표와 고른 대표가 다르면 대표를 지정해요
// 저장된 대표 ID를 돌려줘요
async function saveShowcase({ showcaseIds, representativeId }: PortfolioShowcaseChange) {
  const showcase = await updatePortfolioShowcase(showcaseIds);
  if (representativeId === null || representativeId === showcase.representativePortfolioItemId) {
    return showcase.representativePortfolioItemId;
  }
  try {
    await setRepresentativePortfolio(representativeId);
  } catch (error) {
    throw new RepresentativeSaveError(error);
  }
  return representativeId;
}

// 공개 목록과 대표를 한 번에 저장해요 (포트폴리오 편집 화면)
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
    mutationFn: saveShowcase,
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

// 포트폴리오는 만들었는데, 공개 순서를 대표 아래로 맞추지 못했을 때
// 등록 자체는 됐으니, 화면에서 따로 안내하고 다시 등록하지 않게 하려고 나눠요
export class PortfolioOrderError extends Error {
  constructor(
    readonly createdItem: PortfolioItem,
    readonly cause: unknown,
  ) {
    super('portfolio was created but its showcase order was not adjusted');
    this.name = 'PortfolioOrderError';
  }
}

// 포트폴리오를 하나 추가해요 (포트폴리오 추가 화면)
// 서버는 새 항목을 무조건 공개 1번에 넣고, 6개가 넘으면 맨 뒤 항목을 보관 중으로 밀어내요
// 우리는 대표는 건드리지 않고 새 항목을 대표 바로 아래에 넣기로 해서
// 1. 지금 공개 목록과 대표를 서버에서 새로 받아 기억해요 (저장소 값은 오래됐을 수 있어요)
// 2. 포트폴리오를 만들어요
// 3. 대표가 공개 중이었으면 대표 아래에 새 항목을 넣은 순서로 공개 목록을 다시 저장해요
//    서버가 대표를 밀어내 대표가 풀렸으면 대표도 다시 지정해요
//    대표가 없으면 서버가 정한 순서(새 항목이 1번)를 그대로 둬요
// 끝나면 성공이든 실패든 내 포트폴리오와 내 프로필(공개 포트폴리오 수)을 새로 받아요
export function useCreatePortfolioItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: portfolioKeys.create(),
    mutationFn: async (request: CreatePortfolioItemRequest) => {
      const before = await getMyPortfolioItems();
      const showcaseIds = before
        .filter((item) => item.showcaseOrder !== null)
        .sort((a, b) => (a.showcaseOrder ?? 0) - (b.showcaseOrder ?? 0))
        .map((item) => item.id);
      const representativeId =
        before.find((item) => item.representative && item.showcaseOrder !== null)?.id ?? null;

      const created = await createPortfolioItem(request);
      if (representativeId === null) return created;

      try {
        await saveShowcase({
          showcaseIds: placeNewShowcaseItem(showcaseIds, representativeId, created.id),
          representativeId,
        });
      } catch (error) {
        throw new PortfolioOrderError(created, error);
      }
      return created;
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: portfolioKeys.mine() });
      void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
    },
  });
}

// 내 포트폴리오 하나 (수정 화면)
// 수정은 전체를 덮어써서, 화면을 열 때 서버에서 새로 받은 내용으로 시작해요
export function useMyPortfolioItem(portfolioItemId: number) {
  return useQuery({
    queryKey: portfolioKeys.mineItem(portfolioItemId),
    queryFn: () => getMyPortfolioItem(portfolioItemId),
  });
}

// 포트폴리오 하나를 수정해요
// 성공하면 저장소의 목록과 단건을 서버가 준 항목으로 바로 바꿔서 상세 화면, 마이페이지에 곧바로 보여요
// 끝나면 성공이든 실패든 내 포트폴리오와 내 프로필을 새로 받아요
export function useUpdatePortfolioItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      portfolioItemId,
      request,
    }: {
      portfolioItemId: number;
      request: UpdatePortfolioItemRequest;
    }) => updatePortfolioItem(portfolioItemId, request),
    onSuccess: (updated) => {
      queryClient.setQueryData<PortfolioItem[]>(portfolioKeys.mine(), (items) =>
        items?.map((item) => (item.id === updated.id ? updated : item)),
      );
      queryClient.setQueryData(portfolioKeys.mineItem(updated.id), updated);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: portfolioKeys.mine() });
      void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
    },
  });
}

// 포트폴리오 하나를 지워요
// 성공하면 저장소의 목록에서 바로 빼고, 단건 데이터는 지워요
// 끝나면 성공이든 실패든 내 포트폴리오 목록과 내 프로필(포트폴리오 수, 공개 수)을 새로 받아요
export function useDeletePortfolioItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (portfolioItemId: number) => deletePortfolioItem(portfolioItemId),
    onSuccess: (_, portfolioItemId) => {
      queryClient.setQueryData<PortfolioItem[]>(portfolioKeys.mine(), (items) =>
        items?.filter((item) => item.id !== portfolioItemId),
      );
      queryClient.removeQueries({ queryKey: portfolioKeys.mineItem(portfolioItemId) });
    },
    onSettled: () => {
      // 목록만 새로 받아요 (exact). 지운 항목의 단건까지 다시 받으면 404가 나요
      void queryClient.invalidateQueries({ queryKey: portfolioKeys.mine(), exact: true });
      void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
    },
  });
}
