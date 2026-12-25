import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ProfileReportScreen, type ProfileReportResult } from '../ProfileReportScreen';

// 공통 UI 묶음(@/components/ui)을 불러오면 제스처 라이브러리를 쓰는 컴포넌트도 함께 불러와요
// 테스트 환경에서는 제스처 라이브러리가 동작하지 않고 이 테스트에서 쓰지도 않아서 비워요
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
// 이 테스트에는 이동할 화면이 없어서 나가기 막기와 뒤로 가기를 비워요
jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  usePreventRemove: () => () => {},
}));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

beforeEach(() => {
  jest.clearAllMocks();
});

async function renderScreen(onSubmit: () => Promise<ProfileReportResult>) {
  const onDone = jest.fn();
  const screen = await render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <ProfileReportScreen onSubmit={onSubmit} onDone={onDone} />
    </SafeAreaProvider>,
  );
  return { ...screen, onDone };
}

describe('ProfileReportScreen', () => {
  it('does not send a report before a reason is chosen', async () => {
    const onSubmit = jest.fn(async () => 'submitted' as const);
    const { getByRole } = await renderScreen(onSubmit);

    await fireEvent.press(getByRole('button', { name: '신고하기' }));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('sends the chosen reason with the trimmed description', async () => {
    const onSubmit = jest.fn(async () => 'submitted' as const);
    const { getByRole, getByLabelText } = await renderScreen(onSubmit);

    await fireEvent.press(getByRole('radio', { name: '허위 정보·사칭' }));
    await fireEvent.changeText(getByLabelText('추가 설명'), '  다른 사람 사진을 써요  ');
    await fireEvent.press(getByRole('button', { name: '신고하기' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        reason: 'FALSE_INFORMATION_IMPERSONATION',
        description: '다른 사람 사진을 써요',
      }),
    );
  });

  it('sends null when there is no description', async () => {
    const onSubmit = jest.fn(async () => 'submitted' as const);
    const { getByRole } = await renderScreen(onSubmit);

    await fireEvent.press(getByRole('radio', { name: '기타' }));
    await fireEvent.press(getByRole('button', { name: '신고하기' }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ reason: 'OTHER', description: null }),
    );
  });

  it('tells that the report was received and goes back after confirming', async () => {
    const { getByRole, onDone } = await renderScreen(async () => 'submitted');

    await fireEvent.press(getByRole('radio', { name: '스팸·광고' }));
    await fireEvent.press(getByRole('button', { name: '신고하기' }));

    await waitFor(() => expect(alertSpy).toHaveBeenCalled());
    const [title, , buttons] = alertSpy.mock.calls[0];
    expect(title).toBe('신고가 접수됐어요');
    expect(onDone).not.toHaveBeenCalled();

    buttons?.[0].onPress?.();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('tells that the profile was already reported', async () => {
    const { getByRole } = await renderScreen(async () => 'already-reported');

    await fireEvent.press(getByRole('radio', { name: '스팸·광고' }));
    await fireEvent.press(getByRole('button', { name: '신고하기' }));

    await waitFor(() => expect(alertSpy).toHaveBeenCalled());
    expect(alertSpy.mock.calls[0][0]).toBe('이미 신고한 프로필이에요');
  });

  it('stays on the screen when sending fails', async () => {
    const { getByRole, onDone } = await renderScreen(async () => {
      throw new Error('server');
    });

    await fireEvent.press(getByRole('radio', { name: '스팸·광고' }));
    await fireEvent.press(getByRole('button', { name: '신고하기' }));

    await waitFor(() => expect(alertSpy).toHaveBeenCalled());
    expect(alertSpy.mock.calls[0][0]).toBe('신고하지 못했어요');
    expect(onDone).not.toHaveBeenCalled();
  });
});
