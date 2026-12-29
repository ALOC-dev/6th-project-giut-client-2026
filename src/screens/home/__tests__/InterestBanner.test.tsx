import { fireEvent, render } from '@testing-library/react-native';

import { CATEGORY_LABEL, CATEGORY_OPTIONS } from '@/screens/contests/contest';

import { InterestBanner } from '../InterestBanner';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

describe('InterestBanner', () => {
  it('shows the contest categories in the same order as the contest list filter', async () => {
    const { getByText, getAllByText, queryByText } = await render(
      <InterestBanner onSubmit={jest.fn()} onClose={jest.fn()} />,
    );

    await fireEvent.press(getByText('분야 선택'));

    const labels = CATEGORY_OPTIONS.map((category) => CATEGORY_LABEL[category]);
    expect(labels).toHaveLength(14);
    const shown = getAllByText(new RegExp(`^(${labels.map(escape).join('|')})$`)).map(
      (node) => node.props.children,
    );
    expect(shown).toEqual(labels);
    // 활동 유형 칩은 더 이상 나오지 않아요
    expect(queryByText('해커톤')).toBeNull();
  });

  it('sends the selected categories when asking for alerts', async () => {
    const onSubmit = jest.fn();
    const { getByText } = await render(<InterestBanner onSubmit={onSubmit} onClose={jest.fn()} />);

    await fireEvent.press(getByText('분야 선택'));
    await fireEvent.press(getByText('AI/데이터'));
    await fireEvent.press(getByText('기타'));
    await fireEvent.press(getByText('2개 분야 알림 받기'));

    expect(onSubmit).toHaveBeenCalledWith(['AI_DATA', 'ETC']);
  });
});

function escape(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
}
