import type { PortfolioItem } from './myProfile';

type ShowcasedPortfolioItem = PortfolioItem & { showcaseOrder: number };

const isShowcased = (item: PortfolioItem): item is ShowcasedPortfolioItem =>
  item.showcaseOrder !== null;

// 마이페이지에 보여줄 포트폴리오: 공개로 설정한 항목만 공개 순서대로
// 숨긴 항목(showcaseOrder가 null)은 빼요. 보관/노출은 포트폴리오 편집 화면에서 정해요
// 저장소 데이터가 바뀌지 않게 새 배열을 만들어 돌려줘요
export function getShowcaseItems(items: readonly PortfolioItem[]): ShowcasedPortfolioItem[] {
  return items.filter(isShowcased).sort((a, b) => a.showcaseOrder - b.showcaseOrder);
}
