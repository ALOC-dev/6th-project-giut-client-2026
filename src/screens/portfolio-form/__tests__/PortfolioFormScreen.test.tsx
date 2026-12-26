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

const roleOptions = {
  dev: [
    { code: 'FRONTEND_DEVELOPER', name: '프론트엔드' },
    { code: 'BACKEND_DEVELOPER', name: '백엔드' },
  ],
  design: [{ code: 'UX_DESIGNER', name: 'UX 디자이너' }],
  plan: [],
  mkt: [],
};
const skillOptions = ['React', 'Vue', 'Swift', 'Kotlin', 'Flutter', 'Go'].map((name, index) => ({
  id: index + 1,
  type: 'SKILL' as const,
  name,
}));

async function renderScreen() {
  const onClose = jest.fn();
  const onSubmit = jest.fn();
  const onCreateSkill = jest.fn(async (name: string) => ({
    id: 100,
    type: 'SKILL' as const,
    name,
  }));
  const screen = await render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <PortfolioFormScreen
        title="새 포트폴리오 추가"
        submitLabel="등록 완료"
        roleOptions={roleOptions}
        skillOptions={skillOptions}
        onCreateSkill={onCreateSkill}
        onClose={onClose}
        onSubmit={onSubmit}
      />
    </SafeAreaProvider>,
  );
  return { ...screen, onClose, onSubmit, onCreateSkill };
}

async function pickDate(
  screen: Awaited<ReturnType<typeof renderScreen>>,
  field: '시작일' | '종료일',
  iso: string,
) {
  await fireEvent.press(screen.getByRole('button', { name: `${field}, 선택 안 함` }));
  await fireEvent.press(screen.getByRole('button', { name: new RegExp(formatSpokenDate(iso)) }));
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

  describe('roles and skills', () => {
    it('opens detailed roles under a main role', async () => {
      const { getByRole, queryByRole } = await renderScreen();
      expect(queryByRole('checkbox', { name: '프론트엔드' })).toBeNull();

      await fireEvent.press(getByRole('checkbox', { name: '개발' }));
      await fireEvent.press(getByRole('checkbox', { name: '프론트엔드' }));

      expect(getByRole('checkbox', { name: '프론트엔드' }).props.accessibilityState).toMatchObject({
        checked: true,
      });
    });

    it('allows five skills at most', async () => {
      const { getByRole, getByText } = await renderScreen();

      for (const name of ['React', 'Vue', 'Swift', 'Kotlin', 'Flutter']) {
        await fireEvent.press(getByRole('checkbox', { name }));
      }

      expect(getByText('5/5개 선택')).toBeTruthy();
      expect(getByRole('checkbox', { name: 'Go' }).props.accessibilityState).toMatchObject({
        disabled: true,
      });
    });

    it('asks for a detailed role before creating a new skill', async () => {
      const { getByRole, getByLabelText, onCreateSkill } = await renderScreen();

      await fireEvent.press(getByRole('button', { name: '기술 스택 직접 입력' }));
      await fireEvent.changeText(getByLabelText('추가할 기술 이름'), 'Svelte');
      await fireEvent.press(getByRole('button', { name: '기술 스택 추가' }));

      expect(Alert.alert).toHaveBeenCalledWith(
        '세부 역할을 먼저 골라 주세요',
        '직접 입력한 기술은 고른 세부 역할과 함께 등록돼요',
      );
      expect(onCreateSkill).not.toHaveBeenCalled();
    });

    it('creates a new skill with the chosen detailed roles', async () => {
      const { getByRole, getByLabelText, onCreateSkill } = await renderScreen();
      await fireEvent.press(getByRole('checkbox', { name: '개발' }));
      await fireEvent.press(getByRole('checkbox', { name: '백엔드' }));

      await fireEvent.press(getByRole('button', { name: '기술 스택 직접 입력' }));
      await fireEvent.changeText(getByLabelText('추가할 기술 이름'), 'Svelte');
      await fireEvent.press(getByRole('button', { name: '기술 스택 추가' }));

      expect(onCreateSkill).toHaveBeenCalledWith('Svelte', ['BACKEND_DEVELOPER']);
      expect(getByRole('checkbox', { name: 'Svelte' }).props.accessibilityState).toMatchObject({
        checked: true,
      });
    });
  });

  describe('links', () => {
    it('adds fields up to five and clears the last one instead of removing it', async () => {
      const { getByRole, getByLabelText, queryByLabelText } = await renderScreen();

      for (let i = 0; i < 4; i += 1) {
        await fireEvent.press(getByRole('button', { name: '링크 추가' }));
      }
      expect(getByLabelText('링크 5')).toBeTruthy();
      expect(getByRole('button', { name: '링크 추가' }).props.accessibilityState).toMatchObject({
        disabled: true,
      });

      for (let i = 0; i < 4; i += 1) {
        await fireEvent.press(getByRole('button', { name: '링크 2 지우기' }));
      }
      expect(queryByLabelText('링크 2')).toBeNull();

      await fireEvent.changeText(getByLabelText('링크 1'), 'https://github.com');
      await fireEvent.press(getByRole('button', { name: '링크 1 지우기' }));
      expect(getByLabelText('링크 1').props.value).toBe('');
    });

    it('shows a hint for a link that is not an address once you leave the field', async () => {
      const { getByLabelText, queryByText } = await renderScreen();
      const input = getByLabelText('링크 1');
      const hint = 'http:// 또는 https://로 시작하는 주소를 적어 주세요';

      await fireEvent(input, 'focus');
      await fireEvent.changeText(input, 'github.com');
      expect(queryByText(hint)).toBeNull();

      await fireEvent(input, 'blur');
      expect(queryByText(hint)).toBeTruthy();
    });
  });

  it('turns on the submit button once the required fields are filled, and sends the form', async () => {
    const screen = await renderScreen();
    const { getByRole, getByLabelText, onSubmit } = screen;
    const submit = () => getByRole('button', { name: '등록 완료' });

    await fireEvent.changeText(getByLabelText('프로젝트명'), '기웃');
    await pickDate(screen, '시작일', thisMonthDay(10));
    await fireEvent.press(getByRole('checkbox', { name: '진행 중' }));
    await fireEvent.press(getByRole('checkbox', { name: '개발' }));
    await fireEvent.press(getByRole('checkbox', { name: '프론트엔드' }));
    expect(submit().props.accessibilityState).toMatchObject({ disabled: true });

    await fireEvent.changeText(getByLabelText('프로젝트 설명'), '팀 매칭 앱');
    expect(submit().props.accessibilityState).toMatchObject({ disabled: false });

    // 주소가 아닌 링크가 있으면 다시 꺼져요
    await fireEvent.changeText(getByLabelText('링크 1'), 'github.com');
    expect(submit().props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.changeText(getByLabelText('링크 1'), 'https://github.com/giut');

    await fireEvent.press(submit());
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '기웃',
        startDate: thisMonthDay(10),
        ongoing: true,
        roleSelection: { primaryKeys: ['dev'], roles: ['FRONTEND_DEVELOPER'] },
        description: '팀 매칭 앱',
        links: ['https://github.com/giut'],
      }),
    );
  });
});
