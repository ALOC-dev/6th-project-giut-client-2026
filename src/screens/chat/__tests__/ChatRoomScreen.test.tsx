import { act, render } from '@testing-library/react-native';
import type { KeyboardChatScrollViewProps } from 'react-native-keyboard-controller';

import type { ChatMessage } from '../chatModel';
import ChatRoomScreen from '../ChatRoomScreen';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

// 안쪽 스크롤뷰. 키보드 여백까지 내려가는 scrollToEnd와, FlatList가 쓰는 scrollTo를 구별해요
let mockScrollProps: KeyboardChatScrollViewProps;
const mockScrollToEnd = jest.fn();
const mockScrollTo = jest.fn();
jest.mock('react-native-keyboard-controller', () => {
  const React = jest.requireActual('react');
  const { View: MockView } = jest.requireActual('react-native');
  return {
    KeyboardStickyView: MockView,
    KeyboardChatScrollView: ({
      ref,
      ...props
    }: KeyboardChatScrollViewProps & { ref?: React.Ref<unknown> }) => {
      mockScrollProps = props;
      React.useImperativeHandle(ref, () => ({
        scrollToEnd: mockScrollToEnd,
        scrollTo: mockScrollTo,
      }));
      return <MockView>{props.children}</MockView>;
    },
  };
});

const message = (id: string, who: 'me' | 'them'): ChatMessage =>
  ({ id, who, text: id, at: Date.UTC(2027, 0, 2) }) as ChatMessage;
const FIRST = [message('1', 'them')];
const KEYBOARD = 300;

const screen = (messages: ChatMessage[]) => (
  <ChatRoomScreen partner="김민재" messages={messages} bottomInset={34} />
);
const setKeyboard = (bottom: number) =>
  act(async () => mockScrollProps.onContentInsetChange?.({ top: 0, bottom, left: 0, right: 0 }));
const changeContentSize = () => act(async () => mockScrollProps.onContentSizeChange?.(390, 2000));
// 목록 높이 600, 내용 2000
const scrollTo = (y: number) =>
  act(async () =>
    mockScrollProps.onScroll?.({
      timeStamp: 1,
      nativeEvent: {
        contentOffset: { x: 0, y },
        contentSize: { width: 390, height: 2000 },
        layoutMeasurement: { width: 390, height: 600 },
      },
    } as never),
  );

async function renderRoom() {
  const view = await render(screen(FIRST));
  await changeContentSize();
  mockScrollToEnd.mockClear();
  mockScrollTo.mockClear();
  return view;
}

describe('채팅방 키보드', () => {
  it('입력창이 키보드에 겹치는 만큼 메시지를 덜 올려요', async () => {
    await renderRoom();

    expect(mockScrollProps.offset).toBe(28);
  });

  it('키보드가 열려 있으면 새 메시지가 키보드 위로 보이게 내려요', async () => {
    const view = await renderRoom();
    await setKeyboard(KEYBOARD);
    await scrollTo(1400 + KEYBOARD);

    await view.rerender(screen([...FIRST, message('2', 'them')]));
    await changeContentSize();

    expect(mockScrollToEnd).toHaveBeenCalledWith({ animated: false });
  });

  it('키보드가 열린 채 위의 메시지를 읽고 있으면 상대 메시지가 와도 내리지 않아요', async () => {
    const view = await renderRoom();
    await setKeyboard(KEYBOARD);
    await scrollTo(1400);

    await view.rerender(screen([...FIRST, message('2', 'them')]));
    await changeContentSize();
    expect(mockScrollToEnd).not.toHaveBeenCalled();

    await view.rerender(screen([...FIRST, message('2', 'them'), message('3', 'me')]));
    await changeContentSize();
    expect(mockScrollToEnd).toHaveBeenCalledTimes(1);
  });

  it('키보드가 닫혀 있으면 전처럼 내려요', async () => {
    const view = await renderRoom();
    await setKeyboard(KEYBOARD);
    await scrollTo(1400);
    await setKeyboard(0);

    await view.rerender(screen([...FIRST, message('2', 'them')]));
    await changeContentSize();

    expect(mockScrollTo).toHaveBeenCalled();
    expect(mockScrollToEnd).not.toHaveBeenCalled();
  });
});
