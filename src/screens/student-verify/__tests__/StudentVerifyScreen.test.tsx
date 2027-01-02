import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import StudentVerifyScreen from '../StudentVerifyScreen';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ usePreventRemove: jest.fn() }));

// 화면 맨 위까지 올라가며 투명도나 위치를 바꾸는 부모가 있는지 모아요
function visualShiftsAbove(element: ReturnType<typeof screen.getByText>) {
  const found: unknown[] = [];
  for (let node: typeof element | null = element; node; node = node.parent) {
    const style = StyleSheet.flatten(node.props.style);
    if (style?.opacity !== undefined) found.push({ opacity: style.opacity });
    if (style?.transform !== undefined) found.push({ transform: style.transform });
  }
  return found;
}

describe('StudentVerifyScreen', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('인증코드를 받으면 애니메이션을 기다리지 않고 코드 입력 본문이 제자리에 바로 보인다', async () => {
    const onRequestCode = jest.fn().mockResolvedValue({ ok: true });
    await render(<StudentVerifyScreen onRequestCode={onRequestCode} />);

    await fireEvent.changeText(screen.getByPlaceholderText('아이디'), 'giut');
    await fireEvent.press(screen.getByLabelText('재학생 정보 수집 및 이용 동의'));
    await fireEvent.press(screen.getByText('인증코드 받기'));
    await act(async () => {});

    expect(onRequestCode).toHaveBeenCalledWith('giut@uos.ac.kr');
    const title = screen.getByText('메일로 받은\n인증코드를 입력해주세요');
    expect(visualShiftsAbove(title)).toEqual([]);
    expect(screen.getByLabelText('인증코드 6자리')).toBeTruthy();
  });

  it('학생 인증 첫 화면에서만 기존 계정에 연결할 수 있다고 미리 알린다', async () => {
    const view = await render(<StudentVerifyScreen />);
    expect(screen.getByText(/이미 다른 로그인으로 가입했다면/)).toBeTruthy();

    await view.rerender(<StudentVerifyScreen purpose="link" />);
    expect(screen.queryByText(/이미 다른 로그인으로 가입했다면/)).toBeNull();
  });

  async function openLinkStep(
    onLinkAccount: jest.Mock,
    onDone = jest.fn(),
    linkTo: 'KAKAO' | 'APPLE' = 'KAKAO',
  ) {
    await render(
      <StudentVerifyScreen
        startStep="code"
        onVerify={async () => ({ ok: false, linkTo })}
        onLinkAccount={onLinkAccount}
        onDone={onDone}
      />,
    );
    await fireEvent.changeText(screen.getByLabelText('인증코드 6자리'), '123456');
    await fireEvent.press(screen.getByLabelText('인증하기'));
    await act(async () => {});
  }

  it('이미 가입한 계정이 있으면 연결을 물어보고, 연결하면 완료를 알린다', async () => {
    const onLinkAccount = jest.fn().mockResolvedValue({ ok: true });
    const onDone = jest.fn();
    await openLinkStep(onLinkAccount, onDone);

    expect(screen.getByText('이미 카카오로 가입한\n계정이 있어요')).toBeTruthy();
    expect(onLinkAccount).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByLabelText('기존 계정에 연결하기'));
    await act(async () => jest.advanceTimersByTime(3000));

    expect(onLinkAccount).toHaveBeenCalledTimes(1);
    expect(screen.getByText('계정을 연결했어요', { includeHiddenElements: true })).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('시작하기', { includeHiddenElements: true }));
    expect(onDone).toHaveBeenCalledWith(true);
  });

  it('Apple로 먼저 인증했으면 카카오를 연결할지 물어본다', async () => {
    await openLinkStep(jest.fn(), jest.fn(), 'APPLE');

    expect(screen.getByText('이미 Apple로 가입한\n계정이 있어요')).toBeTruthy();
    expect(screen.getByText(/지금 로그인한 카카오를 기존 계정에 연결할까요/)).toBeTruthy();
  });

  it('잠깐 실패하면 그 자리에서 다시 누를 수 있다', async () => {
    await openLinkStep(jest.fn().mockResolvedValue({ ok: false }));
    await fireEvent.press(screen.getByLabelText('기존 계정에 연결하기'));
    await act(async () => {});

    expect(screen.getByText(/계정을 연결하지 못했어요/)).toBeTruthy();
    expect(screen.getByLabelText('기존 계정에 연결하기')).toBeTruthy();
  });

  it('번호 확인이 만료됐으면 학교 이메일 단계로 돌아간다', async () => {
    await openLinkStep(
      jest.fn().mockResolvedValue({ ok: false, needsNewCode: true, message: '만료됐어요' }),
    );
    await fireEvent.press(screen.getByLabelText('기존 계정에 연결하기'));
    await act(async () => {});

    expect(screen.getByText('만료됐어요')).toBeTruthy();
    expect(screen.getByLabelText('인증코드 받기')).toBeTruthy();
  });
});
