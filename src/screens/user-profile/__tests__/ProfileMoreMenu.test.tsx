import { act, fireEvent, render } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ProfileMoreMenu } from '../ProfileMoreMenu';

// 공통 UI 묶음(@/components/ui)을 불러오면 제스처 라이브러리를 쓰는 컴포넌트도 함께 불러와요
// 테스트 환경에서는 제스처 라이브러리가 동작하지 않고 이 테스트에서 쓰지도 않아서 비워요
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

// 메뉴 위치를 정하려고 화면 위쪽 여백을 읽어서, 테스트에서도 여백 값을 넣어 줘요
const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderMenu(visible = true) {
  const handlers = {
    onClose: jest.fn(),
    onPressShare: jest.fn(),
    onPressBlock: jest.fn(),
    onPressReport: jest.fn(),
  };
  const result = render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <ProfileMoreMenu visible={visible} {...handlers} />
    </SafeAreaProvider>,
  );
  return { ...handlers, result };
}

describe('ProfileMoreMenu', () => {
  it('shows share, block and report in order', async () => {
    const { result } = renderMenu();
    const { getAllByRole } = await result;

    expect(getAllByRole('menuitem').map((item) => item.props.accessibilityLabel)).toEqual([
      '공유하기',
      '차단하기',
      '신고하기',
    ]);
  });

  it('on iOS, runs the chosen item only after the menu has fully closed', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const { result, onClose, onPressShare, onPressBlock, onPressReport } = renderMenu();
    const { getByRole } = await result;

    await fireEvent.press(getByRole('menuitem', { name: '차단하기' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onPressBlock).not.toHaveBeenCalled();

    // 메뉴가 다 닫히면 iOS가 onDismiss를 불러요
    await fireEvent(getByRole('button', { name: '메뉴 닫기' }), 'dismiss');

    expect(onPressBlock).toHaveBeenCalledTimes(1);
    expect(onPressShare).not.toHaveBeenCalled();
    expect(onPressReport).not.toHaveBeenCalled();
  });

  it('on iOS, runs the chosen item once even if onDismiss never comes', async () => {
    jest.useFakeTimers();
    try {
      jest.replaceProperty(Platform, 'OS', 'ios');
      const { result, onPressBlock } = renderMenu();
      const { getByRole } = await result;

      await fireEvent.press(getByRole('menuitem', { name: '차단하기' }));
      expect(onPressBlock).not.toHaveBeenCalled();

      await act(() => jest.advanceTimersByTime(1000));
      expect(onPressBlock).toHaveBeenCalledTimes(1);

      // 늦게 onDismiss가 와도 다시 실행하지 않아요
      await fireEvent(getByRole('button', { name: '메뉴 닫기' }), 'dismiss');
      expect(onPressBlock).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it('on iOS, does not run the item twice when onDismiss comes before the fallback', async () => {
    jest.useFakeTimers();
    try {
      jest.replaceProperty(Platform, 'OS', 'ios');
      const { result, onPressBlock } = renderMenu();
      const { getByRole } = await result;

      await fireEvent.press(getByRole('menuitem', { name: '차단하기' }));
      await fireEvent(getByRole('button', { name: '메뉴 닫기' }), 'dismiss');
      await act(() => jest.advanceTimersByTime(1000));

      expect(onPressBlock).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it('on iOS, closing by the outside runs nothing after dismiss', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const { result, onPressShare, onPressBlock, onPressReport } = renderMenu();
    const { getByRole } = await result;

    await fireEvent.press(getByRole('button', { name: '메뉴 닫기' }));
    await fireEvent(getByRole('button', { name: '메뉴 닫기' }), 'dismiss');

    expect(onPressShare).not.toHaveBeenCalled();
    expect(onPressBlock).not.toHaveBeenCalled();
    expect(onPressReport).not.toHaveBeenCalled();
  });

  it('on Android, closes the menu and runs the chosen item right away', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const { result, onClose, onPressBlock } = renderMenu();
    const { getByRole } = await result;

    await fireEvent.press(getByRole('menuitem', { name: '차단하기' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onPressBlock).toHaveBeenCalledTimes(1);
  });

  it('closes when the outside is pressed', async () => {
    const { result, onClose, onPressReport } = renderMenu();
    const { getByRole } = await result;

    await fireEvent.press(getByRole('button', { name: '메뉴 닫기' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onPressReport).not.toHaveBeenCalled();
  });

  it('shows nothing when closed', async () => {
    const { result } = renderMenu(false);
    const { queryByRole } = await result;

    expect(queryByRole('menuitem')).toBeNull();
  });
});
