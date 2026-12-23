import type { PortfolioItem } from '../myProfile';
import { getShowcaseItems } from '../showcase';

function itemOf(id: number, showcaseOrder: number | null): PortfolioItem {
  return {
    id,
    imageUrl: null,
    imageUrls: [],
    title: `포트폴리오 ${id}`,
    caption: '',
    projectStartDate: null,
    projectEndDate: null,
    teamSize: null,
    roles: [],
    markdownContent: '',
    skillTags: [],
    links: [],
    showcaseOrder,
    representative: false,
  };
}

describe('getShowcaseItems', () => {
  it('keeps only showcased items', () => {
    const items = [itemOf(1, 1), itemOf(2, null), itemOf(3, 2)];

    expect(getShowcaseItems(items).map(({ id }) => id)).toEqual([1, 3]);
  });

  it('sorts by showcase order, not by the order received', () => {
    // 서버 목록은 최신 등록순이라 공개 순서와 다를 수 있어요
    const items = [itemOf(1, 3), itemOf(2, 1), itemOf(3, 2)];

    expect(getShowcaseItems(items).map(({ id }) => id)).toEqual([2, 3, 1]);
  });

  it('returns an empty list when nothing is showcased', () => {
    expect(getShowcaseItems([itemOf(1, null), itemOf(2, null)])).toEqual([]);
    expect(getShowcaseItems([])).toEqual([]);
  });

  it('does not change the original list', () => {
    const items = [itemOf(1, 2), itemOf(2, 1)];

    getShowcaseItems(items);

    expect(items.map(({ id }) => id)).toEqual([1, 2]);
  });
});
