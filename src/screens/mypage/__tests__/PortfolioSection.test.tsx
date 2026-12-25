import { fireEvent, render } from '@testing-library/react-native';

import type { PortfolioItem } from '../myProfile';
import { PortfolioSection } from '../PortfolioSection';

// 공통 UI 묶음(@/components/ui)을 불러오면 제스처 라이브러리를 쓰는 컴포넌트도 함께 불러와요
// 테스트 환경에서는 제스처 라이브러리가 동작하지 않고 이 테스트에서 쓰지도 않아서 비워요
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const item: PortfolioItem = {
  id: 1,
  imageUrl: null,
  imageUrls: [],
  title: '서울시 데이터 공모전 발표',
  caption: '',
  projectStartDate: null,
  projectEndDate: null,
  teamSize: null,
  roles: [],
  markdownContent: '',
  skillTags: [],
  links: [],
  showcaseOrder: 1,
  representative: false,
};

const baseProps = {
  items: [item],
  count: 1,
  emptyMessage: '아직 등록한 포트폴리오가 없어요',
  onPressItem: jest.fn(),
};

describe('PortfolioSection', () => {
  it('shows the items and the count when ready', async () => {
    const { getByText, queryByLabelText } = await render(<PortfolioSection {...baseProps} />);

    expect(getByText('서울시 데이터 공모전 발표')).toBeTruthy();
    expect(getByText(' 1')).toBeTruthy();
    expect(queryByLabelText('포트폴리오 불러오는 중')).toBeNull();
  });

  it('shows a loading indicator and hides the count while loading', async () => {
    const { getByLabelText, queryByText } = await render(
      <PortfolioSection {...baseProps} status="loading" />,
    );

    expect(getByLabelText('포트폴리오 불러오는 중')).toBeTruthy();
    expect(queryByText(' 1')).toBeNull();
    expect(queryByText('서울시 데이터 공모전 발표')).toBeNull();
  });

  it('shows an error with a retry button', async () => {
    const onRetry = jest.fn();
    const { getByText, getByRole, queryByText } = await render(
      <PortfolioSection {...baseProps} status="error" onRetry={onRetry} />,
    );

    expect(getByText('포트폴리오를 불러오지 못했어요')).toBeTruthy();
    expect(queryByText(baseProps.emptyMessage)).toBeNull();

    await fireEvent.press(getByRole('button', { name: '포트폴리오 다시 불러오기' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('keeps the given order and shows the representative item first', async () => {
    const items: PortfolioItem[] = [
      { ...item, id: 1, title: '첫 번째', showcaseOrder: 3 },
      { ...item, id: 2, title: '대표 작업', showcaseOrder: 2, representative: true },
      { ...item, id: 3, title: '세 번째', showcaseOrder: 1 },
    ];
    const { getAllByText } = await render(
      <PortfolioSection {...baseProps} items={items} count={items.length} />,
    );

    // showcaseOrder로 다시 정렬하지 않고 받은 순서를 그대로 써요
    const titles = getAllByText(/^(첫 번째|대표 작업|세 번째)$/).map((node) => node.props.children);
    expect(titles).toEqual(['대표 작업', '첫 번째', '세 번째']);
  });
});
