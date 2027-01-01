import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { AxiosError, type AxiosResponse } from 'axios';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { InquiryScreen } from '../InquiryScreen';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
// 나가기 막기가 켜졌는지만 봐요
let mockPrevented = false;
jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  usePreventRemove: (prevent: boolean) => {
    mockPrevented = prevent;
    return () => {};
  },
}));

const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

beforeEach(() => jest.clearAllMocks());

async function renderScreen(onSubmit: (content: string) => Promise<void>) {
  const onDone = jest.fn();
  const screen = await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      <InquiryScreen maxLength={1000} onSubmit={onSubmit} onDone={onDone} />
    </SafeAreaProvider>,
  );
  const type = (text: string) => fireEvent.changeText(screen.getByLabelText('문의 내용'), text);
  const send = () => fireEvent.press(screen.getByRole('button', { name: '보내기' }));
  return { ...screen, onDone, type, send };
}

describe('InquiryScreen', () => {
  it('빈칸만 있으면 보내지 않고, 1000자까지만 적을 수 있어요', async () => {
    const onSubmit = jest.fn(async () => undefined);
    const { getByLabelText, type, send } = await renderScreen(onSubmit);

    await type('   ');
    await send();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(mockPrevented).toBe(false);
    expect(getByLabelText('문의 내용').props.maxLength).toBe(1000);
  });

  it('앞뒤 빈칸을 빼고 보내고, 접수 안내를 확인하면 돌아가요', async () => {
    const onSubmit = jest.fn(async () => undefined);
    const { onDone, type, send } = await renderScreen(onSubmit);

    await type('  앱이 꺼져요 ');
    expect(mockPrevented).toBe(true);
    await send();

    await waitFor(() => expect(alertSpy).toHaveBeenCalled());
    expect(onSubmit).toHaveBeenCalledWith('앱이 꺼져요');
    const [title, , buttons] = alertSpy.mock.calls[0];
    expect(title).toBe('문의가 접수됐어요');
    expect(onDone).not.toHaveBeenCalled();

    await act(async () => buttons?.[0].onPress?.());
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('실패하면 적은 내용을 남겨 두고 알려요', async () => {
    const { getByLabelText, onDone, type, send } = await renderScreen(async () => {
      throw new Error('network');
    });

    await type('앱이 꺼져요');
    await send();

    await waitFor(() => expect(alertSpy).toHaveBeenCalled());
    expect(alertSpy.mock.calls[0][0]).toBe('문의를 보내지 못했어요');
    expect(getByLabelText('문의 내용').props.value).toBe('앱이 꺼져요');
    expect(onDone).not.toHaveBeenCalled();
  });

  it.each([
    [{ 'retry-after': '7200' }, '2시간 뒤에 다시'],
    [{}, '나중에 다시'],
  ])('하루 한도를 넘으면 언제 다시 보낼 수 있는지 알려요 (%j)', async (headers, expected) => {
    const { type, send } = await renderScreen(async () => {
      throw new AxiosError('429', undefined, undefined, undefined, {
        status: 429,
        headers,
        data: {},
      } as AxiosResponse);
    });

    await type('앱이 꺼져요');
    await send();

    await waitFor(() => expect(alertSpy).toHaveBeenCalled());
    expect(alertSpy.mock.calls[0][0]).toBe('지금은 문의를 더 보낼 수 없어요');
    expect(alertSpy.mock.calls[0][1]).toContain(expected);
  });
});
