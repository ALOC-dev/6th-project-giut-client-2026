import { act, fireEvent, render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { formatSpokenDate, toIsoDate } from '../calendar';
import { pickPortfolioPhotos } from '../pickPortfolioPhotos';
import type { PortfolioForm } from '../portfolioForm';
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
// 나가기 막기가 켜졌는지, 막혔을 때 무엇을 하는지 꺼내 볼 수 있게 해요
let mockPreventRemove: { enabled: boolean; onPrevent: (event: { repeat: () => void }) => void };
const mockDisablePrevention = jest.fn();
jest.mock('expo-router', () => ({
  usePreventRemove: (enabled: boolean, onPrevent: (event: { repeat: () => void }) => void) => {
    mockPreventRemove = { enabled, onPrevent };
    return mockDisablePrevention;
  },
}));
// 실제 업로드 모듈은 네이티브 모듈을 불러와서, 오류 문구 함수만 진짜로 써요
jest.mock('@/api/upload', () => jest.requireActual('@/api/upload/uploadErrors'));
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

async function renderScreen({
  onUploadPhoto = jest.fn(async (localUri: string) =>
    localUri.replace('file:///', 'https://cdn.giut.store/'),
  ),
  onSubmit = jest.fn(async () => {}),
  initialForm,
  onDelete,
}: {
  onUploadPhoto?: jest.Mock;
  onSubmit?: jest.Mock;
  initialForm?: PortfolioForm;
  onDelete?: jest.Mock;
} = {}) {
  const onDeleted = jest.fn();
  const onClose = jest.fn();
  const onDone = jest.fn();
  const onCreateSkill = jest.fn(async (name: string) => ({
    id: 100,
    type: 'SKILL' as const,
    name,
  }));
  const screen = await render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <PortfolioFormScreen
        title={initialForm ? '포트폴리오 수정' : '새 포트폴리오 추가'}
        submitLabel={initialForm ? '수정 완료' : '등록 완료'}
        initialForm={initialForm}
        roleOptions={roleOptions}
        skillOptions={skillOptions}
        onCreateSkill={onCreateSkill}
        onClose={onClose}
        onUploadPhoto={onUploadPhoto}
        onSubmit={onSubmit}
        onDone={onDone}
        onDelete={onDelete}
        onDeleted={onDeleted}
      />
    </SafeAreaProvider>,
  );
  return { ...screen, onClose, onSubmit, onCreateSkill, onUploadPhoto, onDone, onDeleted };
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

  // 필수 항목을 채워요 (사진 2장, 진행 중)
  async function fillRequired(screen: Awaited<ReturnType<typeof renderScreen>>) {
    const { getByRole, getByLabelText } = screen;
    mockedPick.mockResolvedValueOnce(['file:///a.jpg', 'file:///b.jpg']);
    await fireEvent.press(getByRole('button', { name: '사진 추가, 0장 / 최대 3장' }));
    await fireEvent.changeText(getByLabelText('프로젝트명'), '기웃');
    await pickDate(screen, '시작일', thisMonthDay(10));
    await fireEvent.press(getByRole('checkbox', { name: '진행 중' }));
    await fireEvent.press(getByRole('checkbox', { name: '개발' }));
    await fireEvent.press(getByRole('checkbox', { name: '프론트엔드' }));
    await fireEvent.changeText(getByLabelText('프로젝트 설명'), '팀 매칭 앱');
  }

  describe('submit', () => {
    it('turns on only when the required fields are filled and every link is an address', async () => {
      const screen = await renderScreen();
      const submit = () => screen.getByRole('button', { name: '등록 완료' });

      await fillRequired(screen);
      expect(submit().props.accessibilityState).toMatchObject({ disabled: false });

      await fireEvent.changeText(screen.getByLabelText('링크 1'), 'github.com');
      expect(submit().props.accessibilityState).toMatchObject({ disabled: true });
    });

    it('uploads the photos, sends the request with their addresses, and closes', async () => {
      const screen = await renderScreen();
      await fillRequired(screen);
      await fireEvent.changeText(screen.getByLabelText('링크 1'), ' https://github.com/giut ');

      await fireEvent.press(screen.getByRole('button', { name: '등록 완료' }));

      expect(screen.onUploadPhoto.mock.calls.map(([uri]) => uri)).toEqual([
        'file:///a.jpg',
        'file:///b.jpg',
      ]);
      expect(screen.onSubmit).toHaveBeenCalledWith({
        imageUrls: ['https://cdn.giut.store/a.jpg', 'https://cdn.giut.store/b.jpg'],
        title: '기웃',
        caption: '팀 매칭 앱',
        projectStartDate: thisMonthDay(10),
        projectEndDate: null,
        teamSize: 4,
        roles: ['FRONTEND_DEVELOPER'],
        markdownContent: '팀 매칭 앱',
        skillTagIds: [],
        links: ['https://github.com/giut'],
      });
      // 확인 창 없이 나가요
      expect(mockDisablePrevention).toHaveBeenCalled();
      expect(screen.onDone).toHaveBeenCalledTimes(1);
    });

    it('does not send when a photo cannot be uploaded, and only uploads the failed one again', async () => {
      const onUploadPhoto = jest.fn(async (localUri: string) => {
        if (localUri === 'file:///b.jpg') throw new Error('network');
        return localUri.replace('file:///', 'https://cdn.giut.store/');
      });
      const screen = await renderScreen({ onUploadPhoto });
      await fillRequired(screen);

      await fireEvent.press(screen.getByRole('button', { name: '등록 완료' }));

      expect(Alert.alert).toHaveBeenCalledWith(
        '사진을 올리지 못했어요',
        '잠시 후 다시 시도해 주세요',
      );
      expect(screen.onSubmit).not.toHaveBeenCalled();
      expect(screen.onDone).not.toHaveBeenCalled();

      onUploadPhoto.mockImplementation(async (localUri: string) =>
        localUri.replace('file:///', 'https://cdn.giut.store/'),
      );
      await fireEvent.press(screen.getByRole('button', { name: '등록 완료' }));

      expect(onUploadPhoto.mock.calls.map(([uri]) => uri)).toEqual([
        'file:///a.jpg',
        'file:///b.jpg',
        'file:///b.jpg',
      ]);
      expect(screen.onSubmit).toHaveBeenCalledTimes(1);
    });

    it('stays open when the request fails, and does not upload the photos again', async () => {
      const onSubmit = jest.fn().mockRejectedValueOnce(new Error('500'));
      const screen = await renderScreen({ onSubmit });
      await fillRequired(screen);

      await fireEvent.press(screen.getByRole('button', { name: '등록 완료' }));

      expect(Alert.alert).toHaveBeenCalledWith('등록하지 못했어요', '잠시 후 다시 시도해 주세요');
      expect(screen.onDone).not.toHaveBeenCalled();

      onSubmit.mockResolvedValueOnce(undefined);
      await fireEvent.press(screen.getByRole('button', { name: '등록 완료' }));

      expect(screen.onUploadPhoto).toHaveBeenCalledTimes(2);
      expect(onSubmit).toHaveBeenCalledTimes(2);
      expect(screen.onDone).toHaveBeenCalledTimes(1);
    });
  });

  describe('leaving', () => {
    it('lets you leave freely before typing anything', async () => {
      await renderScreen();

      expect(mockPreventRemove.enabled).toBe(false);
    });

    it('asks before leaving once something is typed', async () => {
      const { getByLabelText } = await renderScreen();
      await fireEvent.changeText(getByLabelText('프로젝트명'), '기웃');

      expect(mockPreventRemove.enabled).toBe(true);
      const repeat = jest.fn();
      mockPreventRemove.onPrevent({ repeat });

      expect(Alert.alert).toHaveBeenCalledWith(
        '포트폴리오 작성을 그만둘까요?',
        '입력한 내용은 저장되지 않아요',
        expect.any(Array),
      );
    });
  });

  describe('modify', () => {
    const saved: PortfolioForm = {
      photos: ['https://cdn.giut.store/old.jpg'],
      title: '기웃',
      startDate: '2026-03-01',
      endDate: '2026-06-30',
      ongoing: false,
      participation: 'TEAM',
      teamSize: 5,
      roleSelection: { primaryKeys: ['dev'], roles: ['FRONTEND_DEVELOPER'] },
      skills: [skillOptions[0]],
      description: '팀 매칭 앱',
      links: ['https://github.com/giut'],
    };
    const submit = (screen: Awaited<ReturnType<typeof renderScreen>>) =>
      screen.getByRole('button', { name: '수정 완료' });

    it('starts filled with the saved values', async () => {
      const screen = await renderScreen({ initialForm: saved });

      expect(screen.getByText('포트폴리오 수정')).toBeTruthy();
      expect(screen.getByLabelText('프로젝트명').props.value).toBe('기웃');
      expect(screen.getByLabelText('링크 1').props.value).toBe('https://github.com/giut');
    });

    it('turns the button on only after something changes, and off again when changed back', async () => {
      const screen = await renderScreen({ initialForm: saved });
      expect(submit(screen).props.accessibilityState).toMatchObject({ disabled: true });

      await fireEvent.changeText(screen.getByLabelText('프로젝트명'), '기웃 앱');
      expect(submit(screen).props.accessibilityState).toMatchObject({ disabled: false });

      await fireEvent.changeText(screen.getByLabelText('프로젝트명'), '기웃');
      expect(submit(screen).props.accessibilityState).toMatchObject({ disabled: true });
    });

    it('asks before leaving only when something changed', async () => {
      const screen = await renderScreen({ initialForm: saved });
      expect(mockPreventRemove.enabled).toBe(false);

      await fireEvent.changeText(screen.getByLabelText('프로젝트명'), '기웃 앱');
      expect(mockPreventRemove.enabled).toBe(true);
      mockPreventRemove.onPrevent({ repeat: jest.fn() });

      expect(Alert.alert).toHaveBeenCalledWith(
        '포트폴리오 수정을 그만둘까요?',
        '수정한 내용은 저장되지 않아요',
        expect.any(Array),
      );
    });

    it('keeps the saved photo, uploads only the new one, and sends everything', async () => {
      mockedPick.mockResolvedValueOnce(['file:///new.jpg']);
      const screen = await renderScreen({ initialForm: saved });

      await fireEvent.press(screen.getByRole('button', { name: /^사진 추가/ }));
      await fireEvent.press(submit(screen));

      expect(screen.onUploadPhoto.mock.calls.map(([uri]) => uri)).toEqual(['file:///new.jpg']);
      expect(screen.onSubmit).toHaveBeenCalledWith({
        imageUrls: ['https://cdn.giut.store/old.jpg', 'https://cdn.giut.store/new.jpg'],
        title: '기웃',
        caption: '팀 매칭 앱',
        projectStartDate: '2026-03-01',
        projectEndDate: '2026-06-30',
        teamSize: 5,
        roles: ['FRONTEND_DEVELOPER'],
        markdownContent: '팀 매칭 앱',
        skillTagIds: [1],
        links: ['https://github.com/giut'],
      });
      expect(screen.onDone).toHaveBeenCalledTimes(1);
    });

    it('stays open with a modify message when the request fails', async () => {
      const onSubmit = jest.fn().mockRejectedValueOnce(new Error('500'));
      const screen = await renderScreen({ initialForm: saved, onSubmit });

      await fireEvent.changeText(screen.getByLabelText('프로젝트명'), '기웃 앱');
      await fireEvent.press(submit(screen));

      expect(Alert.alert).toHaveBeenCalledWith('수정하지 못했어요', '잠시 후 다시 시도해 주세요');
      expect(screen.onDone).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    // 확인 창에서 고른 버튼을 눌러요
    const chooseInAlert = async (label: string) => {
      const buttons = (Alert.alert as jest.Mock).mock.calls.at(-1)?.[2] as {
        text: string;
        onPress?: () => void;
      }[];
      await act(async () => buttons.find(({ text }) => text === label)?.onPress?.());
    };

    it('shows the delete button only when deleting is possible', async () => {
      const screen = await renderScreen();

      expect(screen.queryByRole('button', { name: '포트폴리오 삭제' })).toBeNull();
    });

    it('asks first and does nothing when cancelled', async () => {
      const onDelete = jest.fn(async () => {});
      const screen = await renderScreen({ onDelete });

      await fireEvent.press(screen.getByRole('button', { name: '포트폴리오 삭제' }));
      expect(Alert.alert).toHaveBeenCalledWith(
        '포트폴리오를 삭제할까요?',
        '삭제한 포트폴리오는 되돌릴 수 없어요',
        expect.any(Array),
      );
      await chooseInAlert('취소');

      expect(onDelete).not.toHaveBeenCalled();
    });

    it('deletes and leaves without asking about unsaved changes', async () => {
      const onDelete = jest.fn(async () => {});
      const screen = await renderScreen({ onDelete });
      await fireEvent.changeText(screen.getByLabelText('프로젝트명'), '기웃');

      await fireEvent.press(screen.getByRole('button', { name: '포트폴리오 삭제' }));
      await chooseInAlert('삭제');

      expect(onDelete).toHaveBeenCalledTimes(1);
      expect(mockDisablePrevention).toHaveBeenCalled();
      expect(screen.onDeleted).toHaveBeenCalledTimes(1);
      expect(screen.onDone).not.toHaveBeenCalled();
      // 화면이 닫힐 때까지 다른 버튼은 잠겨 있어요
      for (const name of ['포트폴리오 삭제', '닫기', '등록 완료']) {
        expect(screen.getByRole('button', { name }).props.accessibilityState).toMatchObject({
          disabled: true,
        });
      }
    });

    it('stays open when deleting fails', async () => {
      const onDelete = jest.fn().mockRejectedValueOnce(new Error('500'));
      const screen = await renderScreen({ onDelete });

      await fireEvent.press(screen.getByRole('button', { name: '포트폴리오 삭제' }));
      await chooseInAlert('삭제');

      expect(Alert.alert).toHaveBeenLastCalledWith(
        '삭제하지 못했어요',
        '잠시 후 다시 시도해 주세요',
      );
      expect(screen.onDeleted).not.toHaveBeenCalled();
      expect(
        screen.getByRole('button', { name: '포트폴리오 삭제' }).props.accessibilityState,
      ).toMatchObject({
        disabled: false,
      });
    });
  });
});
