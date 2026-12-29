import { fireEvent, render } from '@testing-library/react-native';

import type { ProfileTag } from '@/api/profile';
import { CATEGORY_LABEL, CATEGORY_OPTIONS } from '@/screens/contests/contest';

import { InterestBanner } from '../InterestBanner';
import { toInterestOptions } from '../interestCategories';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const LABELS = CATEGORY_OPTIONS.map((category) => CATEGORY_LABEL[category]);

// 서버 선택지를 일부러 거꾸로 줘요. 화면에서는 공모전 목록 필터 순서로 보여야 해요
const SERVER_OPTIONS: ProfileTag[] = LABELS.map((name, index) => ({
  id: index + 1,
  type: 'INTEREST' as const,
  name,
})).reverse();

const idOf = (name: string) => SERVER_OPTIONS.find((option) => option.name === name)!.id;

const renderBanner = (props: Partial<Parameters<typeof InterestBanner>[0]> = {}) =>
  render(
    <InterestBanner
      options={toInterestOptions(SERVER_OPTIONS)}
      maxCount={3}
      saving={false}
      onSubmit={jest.fn()}
      onClose={jest.fn()}
      {...props}
    />,
  );

describe('InterestBanner', () => {
  it('tells what the interests are for, without the old deadline alert', async () => {
    const { getByText, queryByText } = await renderBanner();

    expect(getByText('관심 분야만 골라두면')).toBeTruthy();
    expect(getByText('딱 맞는 공모전을 추천해드려요')).toBeTruthy();
    expect(queryByText(/마감 3일 전/)).toBeNull();
  });

  it('shows the server options in the same order as the contest list filter', async () => {
    const { getByText, getAllByText } = await renderBanner();

    await fireEvent.press(getByText('분야 선택'));

    expect(LABELS).toHaveLength(14);
    const shown = getAllByText(new RegExp(`^(${LABELS.map(escape).join('|')})$`)).map(
      (node) => node.props.children,
    );
    expect(shown).toEqual(LABELS);
  });

  it('sends the tag ids of the selected options', async () => {
    const onSubmit = jest.fn();
    const { getByText } = await renderBanner({ onSubmit });

    await fireEvent.press(getByText('분야 선택'));
    await fireEvent.press(getByText('AI/데이터'));
    await fireEvent.press(getByText('기타'));
    await fireEvent.press(getByText('2개 분야로 추천받기'));

    expect(onSubmit).toHaveBeenCalledWith([idOf('AI/데이터'), idOf('기타')]);
  });

  it('stops at the max count, and lets a selected option go', async () => {
    const onSubmit = jest.fn();
    const { getByText, queryByText } = await renderBanner({ maxCount: 2, onSubmit });

    await fireEvent.press(getByText('분야 선택'));
    await fireEvent.press(getByText('AI/데이터'));
    expect(queryByText('최대 2개까지 고를 수 있어요')).toBeNull();
    await fireEvent.press(getByText('기타'));
    await fireEvent.press(getByText('과학/공학'));

    expect(getByText('최대 2개까지 고를 수 있어요')).toBeTruthy();
    expect(getByText('2개 분야로 추천받기')).toBeTruthy();

    // 하나를 빼면 다른 분야를 고를 수 있어요
    await fireEvent.press(getByText('기타'));
    await fireEvent.press(getByText('과학/공학'));
    await fireEvent.press(getByText('2개 분야로 추천받기'));
    expect(onSubmit).toHaveBeenCalledWith([idOf('AI/데이터'), idOf('과학/공학')]);
  });

  it('cannot be sent again while saving', async () => {
    const onSubmit = jest.fn();
    const { getByText, getByRole } = await renderBanner({ saving: true, onSubmit });

    await fireEvent.press(getByText('분야 선택'));
    await fireEvent.press(getByText('AI/데이터'));
    await fireEvent.press(getByRole('button', { name: /1개 분야로 추천받기/ }));

    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('toInterestOptions', () => {
  it('puts an unknown option at the end with the etc icon', () => {
    const options = toInterestOptions([
      { id: 99, type: 'INTEREST', name: '새 분야' },
      { id: 3, type: 'INTEREST', name: 'AI/데이터' },
    ]);

    expect(options.map((option) => option.label)).toEqual(['AI/데이터', '새 분야']);
    expect(options[1].Icon).toBe(
      toInterestOptions([{ id: 1, type: 'INTEREST', name: '기타' }])[0].Icon,
    );
  });
});

function escape(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
}
