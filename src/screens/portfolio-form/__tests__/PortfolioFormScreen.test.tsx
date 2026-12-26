import { fireEvent, render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { formatSpokenDate, toIsoDate } from '../calendar';
import { pickPortfolioPhotos } from '../pickPortfolioPhotos';
import { PortfolioFormScreen } from '../PortfolioFormScreen';

// 실제 바텀시트는 제스처 라이브러리를 써서, 테스트에서는 열렸을 때 제목과 내용만 보여줘요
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
// 사진 선택 화면은 네이티브라서 고른 결과만 흉내 내요
jest.mock('../pickPortfolioPhotos', () => ({ pickPortfolioPhotos: jest.fn() }));

const mockedPick = pickPortfolioPhotos as jest.Mock;

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

// 달력은 오늘이 있는 달부터 열려서, 이번 달 날짜로 테스트해요
const now = new Date();
const thisMonthDay = (day: number) => toIsoDate(now.getFullYear(), now.getMonth() + 1, day);

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

async function renderScreen() {
  const onClose = jest.fn();
  const screen = await render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <PortfolioFormScreen title="새 포트폴리오 추가" submitLabel="등록 완료" onClose={onClose} />
    </SafeAreaProvider>,
  );
  return { ...screen, onClose };
}

describe('PortfolioFormScreen', () => {
  it('starts with the submit button off', async () => {
    const { getByRole } = await renderScreen();

    expect(getByRole('button', { name: '등록 완료' }).props.accessibilityState).toMatchObject({
      disabled: true,
    });
  });

  it('closes with the close button', async () => {
    const { getByRole, onClose } = await renderScreen();

    await fireEvent.press(getByRole('button', { name: '닫기' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe('photos', () => {
    it('asks only for the photos that still fit and shows them', async () => {
      mockedPick.mockResolvedValueOnce(['file:///a.jpg', 'file:///b.jpg']);
      const { getByRole, getByLabelText } = await renderScreen();

      await fireEvent.press(getByRole('button', { name: '사진 추가, 0장 / 최대 3장' }));

      expect(mockedPick).toHaveBeenCalledWith(3);
      expect(getByLabelText('고른 사진 2')).toBeTruthy();

      mockedPick.mockResolvedValueOnce(['file:///c.jpg']);
      await fireEvent.press(getByRole('button', { name: '사진 추가, 2장 / 최대 3장' }));
      expect(mockedPick).toHaveBeenLastCalledWith(1);

      // 3장이 되면 더 고를 수 없어요
      expect(
        getByRole('button', { name: '사진 추가, 3장 / 최대 3장' }).props.accessibilityState,
      ).toMatchObject({ disabled: true });
    });

    it('removes a photo', async () => {
      mockedPick.mockResolvedValueOnce(['file:///a.jpg', 'file:///b.jpg']);
      const { getByRole, queryByLabelText } = await renderScreen();
      await fireEvent.press(getByRole('button', { name: '사진 추가, 0장 / 최대 3장' }));

      await fireEvent.press(getByRole('button', { name: '사진 1 빼기' }));

      expect(queryByLabelText('고른 사진 2')).toBeNull();
      expect(getByRole('button', { name: '사진 추가, 1장 / 최대 3장' })).toBeTruthy();
    });

    it('tells when the album cannot be opened', async () => {
      mockedPick.mockRejectedValueOnce(new Error('native'));
      const { getByRole } = await renderScreen();

      await fireEvent.press(getByRole('button', { name: '사진 추가, 0장 / 최대 3장' }));

      expect(Alert.alert).toHaveBeenCalledWith(
        '사진을 불러오지 못했어요',
        '잠시 후 다시 시도해 주세요',
      );
    });
  });

  describe('period', () => {
    it('picks a start date, then only allows end dates from it', async () => {
      const start = thisMonthDay(15);
      const { getByRole, getByText, queryByText } = await renderScreen();

      await fireEvent.press(getByRole('button', { name: '시작일, 선택 안 함' }));
      expect(getByText('시작일 선택')).toBeTruthy();
      await fireEvent.press(getByRole('button', { name: new RegExp(formatSpokenDate(start)) }));

      // 날짜를 고르면 시트가 닫히고 칸에 날짜가 보여요
      expect(queryByText('시작일 선택')).toBeNull();
      expect(getByText(start)).toBeTruthy();

      await fireEvent.press(getByRole('button', { name: '종료일, 선택 안 함' }));
      expect(
        getByRole('button', { name: new RegExp(formatSpokenDate(thisMonthDay(14))) }).props
          .accessibilityState,
      ).toMatchObject({ disabled: true });
      await fireEvent.press(
        getByRole('button', { name: new RegExp(formatSpokenDate(thisMonthDay(20))) }),
      );
      expect(getByText(thisMonthDay(20))).toBeTruthy();
    });

    it('turns off the end date while ongoing', async () => {
      const { getByRole } = await renderScreen();

      await fireEvent.press(getByRole('checkbox', { name: '진행 중' }));

      expect(getByRole('checkbox', { name: '진행 중' }).props.accessibilityState).toMatchObject({
        checked: true,
      });
      expect(
        getByRole('button', { name: '종료일, 선택 안 함' }).props.accessibilityState,
      ).toMatchObject({ disabled: true });
    });
  });

  describe('participation', () => {
    it('changes the team size within its limits', async () => {
      const { getByRole, getByLabelText } = await renderScreen();

      expect(getByLabelText('팀 인원 4명')).toBeTruthy();
      await fireEvent.press(getByRole('button', { name: '팀 인원 한 명 더하기' }));
      expect(getByLabelText('팀 인원 5명')).toBeTruthy();

      for (let i = 0; i < 3; i += 1) {
        await fireEvent.press(getByRole('button', { name: '팀 인원 한 명 빼기' }));
      }
      expect(getByLabelText('팀 인원 2명')).toBeTruthy();
      expect(
        getByRole('button', { name: '팀 인원 한 명 빼기' }).props.accessibilityState,
      ).toMatchObject({ disabled: true });
    });

    it('hides the team size when working alone', async () => {
      const { getByRole, queryByText } = await renderScreen();

      await fireEvent.press(getByRole('button', { name: '개인' }));

      expect(queryByText('팀 인원')).toBeNull();
    });
  });
});
