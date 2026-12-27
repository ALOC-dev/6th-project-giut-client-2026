import type { PortfolioItem } from '@/api/profile';

// 공개 프로필에 보여줄 수 있는 최대 개수 (서버 제한)
export const MAX_SHOWCASE = 6;

// 편집 중인 상태. 저장하기를 누르기 전까지는 화면 안에서만 바뀌어요
export type ShowcaseDraft = {
  showcaseIds: number[]; // 노출 중인 항목. 공개 순서대로
  representativeId: number | null; // 대표. 노출 중인 항목 중 하나거나 null
};

// 서버에서 받은 목록으로 처음 상태를 만들어요
// 노출 중: showcaseOrder 순서대로 / 대표: representative인 항목 (노출 중일 때만)
export function createShowcaseDraft(items: readonly PortfolioItem[]): ShowcaseDraft {
  const showcaseIds = items
    .filter((item) => item.showcaseOrder !== null)
    .sort((a, b) => (a.showcaseOrder ?? 0) - (b.showcaseOrder ?? 0))
    .map((item) => item.id);
  const representative = items.find((item) => item.representative && showcaseIds.includes(item.id));
  return { showcaseIds, representativeId: representative?.id ?? null };
}

// 체크 바꾸기
// - 노출 중이면 보관함으로 옮겨요. 대표였으면 대표도 풀려요
// - 보관함이면 노출 중 맨 뒤에 붙여요. 이미 6개면 바꾸지 않고 'full'을 돌려줘요
export function toggleShowcase(draft: ShowcaseDraft, id: number): ShowcaseDraft | 'full' {
  if (draft.showcaseIds.includes(id)) {
    return {
      showcaseIds: draft.showcaseIds.filter((showcaseId) => showcaseId !== id),
      representativeId: draft.representativeId === id ? null : draft.representativeId,
    };
  }
  if (draft.showcaseIds.length >= MAX_SHOWCASE) return 'full';
  return { ...draft, showcaseIds: [...draft.showcaseIds, id] };
}

// 대표 바꾸기. 노출 중인 항목만 대표가 될 수 있어요
export function setShowcaseRepresentative(draft: ShowcaseDraft, id: number): ShowcaseDraft {
  if (!draft.showcaseIds.includes(id)) return draft;
  return { ...draft, representativeId: id };
}

// 처음 상태와 달라졌는지. 노출 순서도 비교해요
export function isShowcaseChanged(initial: ShowcaseDraft, draft: ShowcaseDraft) {
  return (
    initial.representativeId !== draft.representativeId ||
    initial.showcaseIds.length !== draft.showcaseIds.length ||
    initial.showcaseIds.some((id, index) => draft.showcaseIds[index] !== id)
  );
}

// 편집 중에 삭제된 항목을 빼요. 대표였으면 대표도 풀려요
// 바뀐 게 없으면 받은 상태를 그대로 돌려줘요
export function keepExistingItems(draft: ShowcaseDraft, existingIds: ReadonlySet<number>) {
  const showcaseIds = draft.showcaseIds.filter((id) => existingIds.has(id));
  const representativeId =
    draft.representativeId !== null && existingIds.has(draft.representativeId)
      ? draft.representativeId
      : null;
  if (
    showcaseIds.length === draft.showcaseIds.length &&
    representativeId === draft.representativeId
  ) {
    return draft;
  }
  return { showcaseIds, representativeId };
}
