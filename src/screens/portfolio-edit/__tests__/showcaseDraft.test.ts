import type { PortfolioItem } from '@/api/profile';

import {
  createShowcaseDraft,
  isShowcaseChanged,
  keepExistingItems,
  setShowcaseRepresentative,
  toggleShowcase,
} from '../showcaseDraft';

// 이 로직은 id, showcaseOrder, representative만 봐요
const item = (id: number, showcaseOrder: number | null, representative = false) =>
  ({ id, showcaseOrder, representative }) as PortfolioItem;

describe('createShowcaseDraft', () => {
  it('lists showcased items by showcase order and keeps the representative', () => {
    const draft = createShowcaseDraft([item(1, 2), item(2, null), item(3, 1, true)]);

    expect(draft).toEqual({ showcaseIds: [3, 1], representativeId: 3 });
  });

  it('ignores a representative that is not showcased', () => {
    expect(createShowcaseDraft([item(1, null, true)]).representativeId).toBeNull();
  });
});

describe('toggleShowcase', () => {
  it('adds an archived item to the end', () => {
    expect(toggleShowcase({ showcaseIds: [3, 1], representativeId: 3 }, 2)).toEqual({
      showcaseIds: [3, 1, 2],
      representativeId: 3,
    });
  });

  it('archives a showcased item and clears it as representative', () => {
    expect(toggleShowcase({ showcaseIds: [3, 1], representativeId: 3 }, 3)).toEqual({
      showcaseIds: [1],
      representativeId: null,
    });
  });

  it('keeps the representative when another item is archived', () => {
    expect(toggleShowcase({ showcaseIds: [3, 1], representativeId: 3 }, 1)).toEqual({
      showcaseIds: [3],
      representativeId: 3,
    });
  });

  it('refuses a seventh item', () => {
    const full = { showcaseIds: [1, 2, 3, 4, 5, 6], representativeId: null };

    expect(toggleShowcase(full, 7)).toBe('full');
    // 이미 6개여도 빼는 건 돼요
    expect(toggleShowcase(full, 6)).toEqual({
      showcaseIds: [1, 2, 3, 4, 5],
      representativeId: null,
    });
  });
});

describe('setShowcaseRepresentative', () => {
  it('changes the representative among showcased items only', () => {
    const draft = { showcaseIds: [3, 1], representativeId: 3 };

    expect(setShowcaseRepresentative(draft, 1).representativeId).toBe(1);
    expect(setShowcaseRepresentative(draft, 2)).toBe(draft);
  });
});

describe('isShowcaseChanged', () => {
  const initial = { showcaseIds: [3, 1], representativeId: 3 };

  it('is unchanged after undoing a change', () => {
    const archived = toggleShowcase(initial, 1);
    if (archived === 'full') throw new Error('unexpected');
    const restored = toggleShowcase(archived, 1);
    if (restored === 'full') throw new Error('unexpected');

    expect(isShowcaseChanged(initial, restored)).toBe(false);
  });

  it('notices a new order, a new item and a new representative', () => {
    expect(isShowcaseChanged(initial, { showcaseIds: [1, 3], representativeId: 3 })).toBe(true);
    expect(isShowcaseChanged(initial, { showcaseIds: [3, 1, 2], representativeId: 3 })).toBe(true);
    expect(isShowcaseChanged(initial, { showcaseIds: [3, 1], representativeId: 1 })).toBe(true);
  });
});

describe('keepExistingItems', () => {
  const draft = { showcaseIds: [1, 2, 3], representativeId: 1 };

  it('removes deleted items and the star with them', () => {
    expect(keepExistingItems(draft, new Set([2, 3, 4]))).toEqual({
      showcaseIds: [2, 3],
      representativeId: null,
    });
    expect(keepExistingItems(draft, new Set([1, 3]))).toEqual({
      showcaseIds: [1, 3],
      representativeId: 1,
    });
  });

  it('gives back the same draft when nothing was deleted', () => {
    expect(keepExistingItems(draft, new Set([1, 2, 3, 4]))).toBe(draft);
  });
});
