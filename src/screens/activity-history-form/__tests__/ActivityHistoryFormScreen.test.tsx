import { fireEvent, render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ACTIVITY_CATEGORY_COLOR } from '@/screens/mypage/activityCategoryColor';

import { ActivityHistoryFormScreen } from '../ActivityHistoryFormScreen';

// 나가기 막기: 막는 중인지와, 막혔을 때 부르는 함수를 기억해요
let mockPreventing = false;
let mockOnPrevent: ((options: { repeat: () => void }) => void) | undefined;
jest.mock('expo-router', () => ({
  usePreventRemove: (prevent: boolean, callback: typeof mockOnPrevent) => {
    mockPreventing = prevent;
    mockOnPrevent = callback;
    return () => undefined;
  },
}));
// 바텀시트는 열렸을 때만 제목과 내용을 그려요
jest.mock('@/components/ui/BottomSheet', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    BottomSheet: ({
      visible,
      title,
      children,
    }: {
      visible: boolean;
      title?: string;
      children: ReactNode;
    }) =>
      visible ? (
        <>
          <Text>{title}</Text>
          {children}
        </>
      ) : null,
  };
});
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const renderScreen = () =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <ActivityHistoryFormScreen title="활동 이력 추가" submitLabel="추가하기" onBack={jest.fn()} />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  mockPreventing = false;
  mockOnPrevent = undefined;
});

describe('ActivityHistoryFormScreen', () => {
  it('shows the empty form with the add button off', async () => {
    const { getByText, getByRole, getByPlaceholderText, getAllByText } = await renderScreen();

    expect(getByRole('header', { name: '활동 이력 추가' })).toBeTruthy();
    expect(getByPlaceholderText('활동 이름을 입력해주세요')).toBeTruthy();
    expect(getByPlaceholderText('기관이나 단체 이름을 입력해주세요')).toBeTruthy();
    expect(getAllByText('연·월 선택')).toHaveLength(2);
    expect(getByText('추가하기')).toBeTruthy();
    expect(getByRole('button', { name: '추가하기' })).toBeDisabled();
  });

  it('picks one category at a time', async () => {
    const { getByRole } = await renderScreen();

    await fireEvent.press(getByRole('radio', { name: '동아리' }));
    expect(getByRole('radio', { name: '동아리' })).toBeSelected();

    await fireEvent.press(getByRole('radio', { name: '인턴' }));
    expect(getByRole('radio', { name: '인턴' })).toBeSelected();
    expect(getByRole('radio', { name: '동아리' })).not.toBeSelected();
  });

  it('shows the picked category in its my page badge color', async () => {
    const { getByRole, getByText } = await renderScreen();

    await fireEvent.press(getByRole('radio', { name: '인턴' }));

    expect(getByRole('radio', { name: '인턴' })).toHaveStyle({
      backgroundColor: ACTIVITY_CATEGORY_COLOR.INTERNSHIP.tint,
      borderColor: ACTIVITY_CATEGORY_COLOR.INTERNSHIP.text,
    });
    expect(getByText('인턴')).toHaveStyle({ color: ACTIVITY_CATEGORY_COLOR.INTERNSHIP.text });
  });

  it('turns off the end month for awards and certifications', async () => {
    const { getByRole } = await renderScreen();
    const endMonth = () => getByRole('button', { name: '종료 날짜, 선택 안 함' });

    expect(endMonth()).toBeEnabled();
    await fireEvent.press(getByRole('radio', { name: '수상' }));
    expect(endMonth()).toBeDisabled();
    await fireEvent.press(getByRole('radio', { name: '대외활동' }));
    expect(endMonth()).toBeEnabled();
    await fireEvent.press(getByRole('radio', { name: '자격증' }));
    expect(endMonth()).toBeDisabled();
  });

  it('asks before leaving only after something is entered', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const { getByLabelText } = await renderScreen();
    expect(mockPreventing).toBe(false);

    await fireEvent.changeText(getByLabelText('제목'), 'ALOC');
    expect(mockPreventing).toBe(true);

    mockOnPrevent?.({ repeat: jest.fn() });
    expect(alert).toHaveBeenCalledWith(
      '활동 이력 작성을 그만둘까요?',
      '입력한 내용은 저장되지 않아요',
      expect.any(Array),
    );
    alert.mockRestore();
  });

  describe('month picker', () => {
    const year = new Date().getFullYear();
    const pickMonth = async (
      screen: Awaited<ReturnType<typeof renderScreen>>,
      field: string,
      monthNumber: number,
    ) => {
      await fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${field},`) }));
      await fireEvent.press(
        screen.getByRole('button', { name: new RegExp(`^${year}년 ${monthNumber}월`) }),
      );
    };
    const mm = (monthNumber: number) => String(monthNumber).padStart(2, '0');

    it('picks the start and end months and turns on the add button', async () => {
      const screen = await renderScreen();
      await fireEvent.press(screen.getByRole('radio', { name: '동아리' }));
      await fireEvent.changeText(screen.getByLabelText('제목'), 'ALOC');
      await fireEvent.changeText(screen.getByLabelText('주최 기관'), '학교');

      await pickMonth(screen, '시작 날짜', 3);
      // 고르면 시트가 닫혀요
      expect(screen.queryByText('시작 날짜 선택')).toBeNull();
      expect(screen.getByText(`${year}.03`)).toBeTruthy();
      expect(screen.getByRole('button', { name: '추가하기' })).toBeDisabled();

      await pickMonth(screen, '종료 날짜', 6);
      expect(screen.getByText(`${year}.06`)).toBeTruthy();
      expect(screen.getByRole('button', { name: '추가하기' })).toBeEnabled();
    });

    it('does not let the end month go before the start month', async () => {
      const screen = await renderScreen();
      await pickMonth(screen, '시작 날짜', 5);

      await fireEvent.press(screen.getByRole('button', { name: /^종료 날짜,/ }));

      expect(screen.getByText('종료 날짜 선택')).toBeTruthy();
      expect(screen.getByRole('button', { name: new RegExp(`^${year}년 4월`) })).toBeDisabled();
      expect(screen.getByRole('button', { name: new RegExp(`^${year}년 5월`) })).toBeEnabled();
    });

    it('can move to another year, including future years', async () => {
      const screen = await renderScreen();
      await fireEvent.press(screen.getByRole('button', { name: /^시작 날짜,/ }));

      await fireEvent.press(screen.getByRole('button', { name: '다음 해' }));
      await fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${year + 1}년 1월`) }));

      expect(screen.getByText(`${year + 1}.01`)).toBeTruthy();
    });

    it('fills the end month with the start month for awards', async () => {
      const screen = await renderScreen();
      await fireEvent.press(screen.getByRole('radio', { name: '수상' }));

      await pickMonth(screen, '시작 날짜', 7);

      expect(screen.getByRole('button', { name: `종료 날짜, ${year}년 7월` })).toBeDisabled();
      expect(screen.getAllByText(`${year}.${mm(7)}`)).toHaveLength(2);
    });
  });
});
