import { fireEvent, render } from '@testing-library/react-native';

import { toIsoDate } from '@/screens/portfolio-form/calendar';

import { DeadlineSection, type DeadlineContest } from '../DeadlineSection';

// 공통 UI 묶음(@/components/ui)을 불러오면 제스처 라이브러리를 쓰는 컴포넌트도 함께 불러와요
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), navigate: jest.fn() } }));

// 오늘부터 며칠 뒤 날짜 ('YYYY-MM-DD')
const daysLater = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toIsoDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
};

const contest = (id: string, title: string, deadline: string | null): DeadlineContest => ({
  id,
  title,
  deadline,
  category: 'AI_DATA',
});

describe('DeadlineSection', () => {
  it('shows loading until the list arrives', async () => {
    const { getByLabelText, getByText } = await render(
      <DeadlineSection
        contests={undefined}
        isError={false}
        onRetry={jest.fn()}
        onPressMore={jest.fn()}
      />,
    );

    expect(getByText('일주일 내 마감')).toBeTruthy();
    expect(getByLabelText('마감 임박 공모전 불러오는 중')).toBeTruthy();
  });

  it('lets you try again when loading fails', async () => {
    const onRetry = jest.fn();
    const { getByRole, getByText } = await render(
      <DeadlineSection contests={undefined} isError onRetry={onRetry} onPressMore={jest.fn()} />,
    );

    expect(getByText('마감 임박 공모전을 불러오지 못했어요')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: '마감 임박 공모전 다시 불러오기' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('guides to other contests when nothing closes within a week', async () => {
    const { getByRole } = await render(
      <DeadlineSection contests={[]} isError={false} onRetry={jest.fn()} onPressMore={jest.fn()} />,
    );

    expect(
      getByRole('button', { name: '일주일 내 마감되는 공고가 없어요. 다른 공모전 둘러보기' }),
    ).toBeTruthy();
  });

  it('shows the server list as it is, without picking by date again', async () => {
    const onPressMore = jest.fn();
    const { getByRole, queryByRole } = await render(
      <DeadlineSection
        contests={[
          contest('1', '오늘 마감 공모전', daysLater(0)),
          // 시각 기준 7일 안이라 7일째 날도 올 수 있어요 (예전에는 D-6까지만 보여줬어요)
          contest('2', '7일 뒤 마감 공모전', daysLater(7)),
          // 마감일이 없으면 D-day를 보여줄 수 없어서 빼요
          contest('3', '마감일 없는 공모전', null),
        ]}
        isError={false}
        onRetry={jest.fn()}
        onPressMore={onPressMore}
      />,
    );

    expect(getByRole('button', { name: /^오늘 마감 공모전, D-DAY/ })).toBeTruthy();
    expect(getByRole('button', { name: /^7일 뒤 마감 공모전, D-7/ })).toBeTruthy();
    expect(queryByRole('button', { name: /마감일 없는 공모전/ })).toBeNull();

    await fireEvent.press(getByRole('button', { name: '일주일 내 마감 공모전 더보기' }));
    expect(onPressMore).toHaveBeenCalledTimes(1);
  });
});
