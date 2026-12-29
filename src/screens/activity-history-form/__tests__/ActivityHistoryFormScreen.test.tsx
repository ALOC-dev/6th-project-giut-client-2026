import { act, fireEvent, render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ACTIVITY_CATEGORY_COLOR } from '@/screens/mypage/activityCategoryColor';

import { ActivityHistoryFormScreen } from '../ActivityHistoryFormScreen';

// 나가기 막기: 막는 중인지와, 막혔을 때 부르는 함수를 기억해요
let mockPreventing = false;
const mockDisablePrevention = jest.fn();
let mockOnPrevent: ((options: { repeat: () => void }) => void) | undefined;
jest.mock('expo-router', () => ({
  usePreventRemove: (prevent: boolean, callback: typeof mockOnPrevent) => {
    mockPreventing = prevent;
    mockOnPrevent = callback;
    return mockDisablePrevention;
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

type ScreenProps = Parameters<typeof ActivityHistoryFormScreen>[0];

const renderScreen = (props: Partial<ScreenProps> = {}) =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <ActivityHistoryFormScreen
        title="활동 이력 추가"
        submitLabel="추가하기"
        onBack={jest.fn()}
        onSubmit={jest.fn()}
        onDone={jest.fn()}
        {...props}
      />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  mockDisablePrevention.mockClear();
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

  describe('add', () => {
    const year = new Date().getFullYear();

    // 동아리, ALOC, 학교, 올해 3월 ~ 6월로 채워요
    const fillForm = async (screen: Awaited<ReturnType<typeof renderScreen>>) => {
      await fireEvent.press(screen.getByRole('radio', { name: '동아리' }));
      await fireEvent.changeText(screen.getByLabelText('제목'), '  ALOC ');
      await fireEvent.changeText(screen.getByLabelText('주최 기관'), '학교');
      await fireEvent.press(screen.getByRole('button', { name: /^시작 날짜,/ }));
      await fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${year}년 3월`) }));
      await fireEvent.press(screen.getByRole('button', { name: /^종료 날짜,/ }));
      await fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${year}년 6월`) }));
    };

    it('sends the trimmed form and leaves without asking', async () => {
      const onSubmit = jest.fn().mockResolvedValue(undefined);
      const onDone = jest.fn();
      const screen = await renderScreen({ onSubmit, onDone });
      await fillForm(screen);

      await act(async () => {
        await fireEvent.press(screen.getByRole('button', { name: '추가하기' }));
      });

      expect(onSubmit).toHaveBeenCalledWith({
        category: 'CLUB',
        title: 'ALOC',
        organization: '학교',
        startMonth: `${year}-03`,
        endMonth: `${year}-06`,
      });
      expect(mockDisablePrevention).toHaveBeenCalledTimes(1);
      expect(onDone).toHaveBeenCalledTimes(1);

      // 화면이 닫히기 전에 한 번 더 눌러도 다시 보내지 않아요
      await act(async () => {
        await fireEvent.press(screen.getByRole('button', { name: '추가하기' }));
      });
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('button', { name: '뒤로 가기' })).toBeDisabled();
    });

    it('sends only once while adding and blocks leaving', async () => {
      let finish = () => undefined as void;
      const onSubmit = jest.fn(() => new Promise<void>((resolve) => (finish = () => resolve())));
      const screen = await renderScreen({ onSubmit });
      await fillForm(screen);

      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
      const button = screen.getByRole('button', { name: '추가하기' });

      // 화면이 다시 그려지기 전에 연달아 눌러요
      await act(async () => {
        void fireEvent.press(button);
        void fireEvent.press(button);
      });

      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('button', { name: '뒤로 가기' })).toBeDisabled();
      // 추가 중에 스와이프나 안드로이드 뒤로 가기로 나가려 하면 확인 창 없이 막아요
      expect(mockPreventing).toBe(true);
      mockOnPrevent?.({ repeat: jest.fn() });
      expect(alert).not.toHaveBeenCalled();

      await act(async () => finish());
      alert.mockRestore();
    });

    it('keeps the input and lets you try again when adding fails', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
      const onSubmit = jest.fn().mockRejectedValue(new Error('network'));
      const onDone = jest.fn();
      const screen = await renderScreen({ onSubmit, onDone });
      await fillForm(screen);

      await act(async () => {
        await fireEvent.press(screen.getByRole('button', { name: '추가하기' }));
      });

      expect(alert).toHaveBeenCalledWith('추가하지 못했어요', '잠시 후 다시 시도해 주세요');
      expect(onDone).not.toHaveBeenCalled();
      expect(screen.getByLabelText('제목').props.value).toBe('  ALOC ');
      expect(screen.getByRole('button', { name: '추가하기' })).toBeEnabled();
      // 입력이 남아 있으니 나가기 확인은 그대로예요
      expect(mockPreventing).toBe(true);
      alert.mockRestore();
    });
  });

  describe('modify', () => {
    const initialForm = {
      category: 'CLUB' as const,
      title: 'ALOC',
      organization: '학교',
      startMonth: '2024-03',
      endMonth: '2025-02',
    };
    const renderModify = (props: Partial<ScreenProps> = {}) =>
      renderScreen({
        title: '활동 이력 수정',
        submitLabel: '수정하기',
        initialForm,
        onDelete: jest.fn().mockResolvedValue(undefined),
        onDeleted: jest.fn(),
        ...props,
      });

    it('opens with the saved values and the button off until something changes', async () => {
      const screen = await renderModify();

      expect(screen.getByRole('header', { name: '활동 이력 수정' })).toBeTruthy();
      expect(screen.getByRole('radio', { name: '동아리' })).toBeSelected();
      expect(screen.getByLabelText('제목').props.value).toBe('ALOC');
      expect(screen.getByLabelText('주최 기관').props.value).toBe('학교');
      expect(screen.getByText('2024.03')).toBeTruthy();
      expect(screen.getByText('2025.02')).toBeTruthy();
      expect(screen.getByRole('button', { name: '수정하기' })).toBeDisabled();
      // 바꾼 게 없으면 나가기 확인 창도 없어요
      expect(mockPreventing).toBe(false);

      await fireEvent.changeText(screen.getByLabelText('제목'), 'ALOC 2기');

      expect(screen.getByRole('button', { name: '수정하기' })).toBeEnabled();
      expect(mockPreventing).toBe(true);
    });

    it('sends the whole changed form', async () => {
      const onSubmit = jest.fn().mockResolvedValue(undefined);
      const onDone = jest.fn();
      const screen = await renderModify({ onSubmit, onDone });
      await fireEvent.changeText(screen.getByLabelText('제목'), 'ALOC 2기');

      await act(async () => {
        await fireEvent.press(screen.getByRole('button', { name: '수정하기' }));
      });

      expect(onSubmit).toHaveBeenCalledWith({ ...initialForm, title: 'ALOC 2기' });
      expect(onDone).toHaveBeenCalledTimes(1);
    });

    it('shows the modify message when modifying fails', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
      const screen = await renderModify({ onSubmit: jest.fn().mockRejectedValue(new Error('x')) });
      await fireEvent.changeText(screen.getByLabelText('제목'), 'ALOC 2기');

      await act(async () => {
        await fireEvent.press(screen.getByRole('button', { name: '수정하기' }));
      });

      expect(alert).toHaveBeenCalledWith('수정하지 못했어요', '잠시 후 다시 시도해 주세요');
      alert.mockRestore();
    });

    it('deletes after confirming and leaves without asking', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
      const onDelete = jest.fn().mockResolvedValue(undefined);
      const onDeleted = jest.fn();
      const screen = await renderModify({ onDelete, onDeleted });

      await fireEvent.press(screen.getByRole('button', { name: '활동 이력 삭제' }));
      expect(onDelete).not.toHaveBeenCalled();
      const [title, , buttons] = alert.mock.calls[0];
      expect(title).toBe('활동 이력을 삭제할까요?');

      await act(async () => {
        buttons?.find((button) => button.text === '삭제')?.onPress?.();
      });

      expect(onDelete).toHaveBeenCalledTimes(1);
      expect(mockDisablePrevention).toHaveBeenCalledTimes(1);
      expect(onDeleted).toHaveBeenCalledTimes(1);
      alert.mockRestore();
    });

    it('blocks leaving while deleting even without changes', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
      let finish = () => undefined as void;
      const onDelete = jest.fn(() => new Promise<void>((resolve) => (finish = () => resolve())));
      const screen = await renderModify({ onDelete });
      expect(mockPreventing).toBe(false);

      await fireEvent.press(screen.getByRole('button', { name: '활동 이력 삭제' }));
      await act(async () => {
        alert.mock.calls[0][2]?.find((button) => button.text === '삭제')?.onPress?.();
      });

      expect(mockPreventing).toBe(true);
      expect(screen.getByRole('button', { name: '뒤로 가기' })).toBeDisabled();
      expect(screen.getByText('삭제하는 중')).toBeTruthy();
      await act(async () => finish());
      alert.mockRestore();
    });

    it('stays when deleting fails', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
      const onDeleted = jest.fn();
      const screen = await renderModify({
        onDelete: jest.fn().mockRejectedValue(new Error('network')),
        onDeleted,
      });

      await fireEvent.press(screen.getByRole('button', { name: '활동 이력 삭제' }));
      await act(async () => {
        alert.mock.calls[0][2]?.find((button) => button.text === '삭제')?.onPress?.();
      });

      expect(alert).toHaveBeenLastCalledWith('삭제하지 못했어요', '잠시 후 다시 시도해 주세요');
      expect(onDeleted).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: '활동 이력 삭제' })).toBeEnabled();
      alert.mockRestore();
    });

    it('has no delete button when adding', async () => {
      const screen = await renderScreen();

      expect(screen.queryByRole('button', { name: '활동 이력 삭제' })).toBeNull();
    });
  });
});
