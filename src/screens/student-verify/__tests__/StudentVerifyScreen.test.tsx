import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import StudentVerifyScreen from '../StudentVerifyScreen';

// 열렸을 때만 내용을 보여줘요
jest.mock('@/components/ui/BottomSheet', () => ({
  BottomSheet: ({
    visible,
    children,
    footer,
  }: {
    visible: boolean;
    children: React.ReactNode;
    footer: React.ReactNode;
  }) =>
    visible ? (
      <>
        {children}
        {footer}
      </>
    ) : null,
}));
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

  it('보기를 누르면 동의 내용을 보여주고, 닫아도 동의한 것으로 바뀌지 않는다', async () => {
    await render(<StudentVerifyScreen />);
    expect(screen.queryByText('수집·이용 목적')).toBeNull();

    await fireEvent.press(screen.getByLabelText('재학생 정보 수집 및 이용 동의 내용 보기'));
    for (const title of [
      '수집·이용 목적',
      '수집 항목',
      '보유 및 이용 기간',
      '인증 메일 발송 위탁과 국외 이전',
      '동의를 거부할 권리',
    ]) {
      expect(screen.getByText(title)).toBeTruthy();
    }

    await fireEvent.press(screen.getByText('확인'));
    expect(screen.queryByText('수집·이용 목적')).toBeNull();
    expect(
      screen.getByLabelText('재학생 정보 수집 및 이용 동의').props.accessibilityState.checked,
    ).toBe(false);
  });
});
