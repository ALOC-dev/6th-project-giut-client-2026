import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { measureGuideTarget, type GuideTargetKey } from '../guideTargets';
import { HomeGuide } from '../HomeGuide';

jest.mock('../guideTargets', () => ({ measureGuideTarget: jest.fn() }));
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const RECTS: Record<GuideTargetKey, { x: number; y: number; width: number; height: number }> = {
  'home.deadline': { x: 0, y: 113, width: 390, height: 294 },
  'home.category': { x: 0, y: 407, width: 390, height: 220 },
  'tab.giuthub': { x: 162, y: 762, width: 66, height: 64 },
  'tab.team': { x: 97, y: 762, width: 66, height: 64 },
};

function setTargets(missing: GuideTargetKey[] = []) {
  jest
    .mocked(measureGuideTarget)
    .mockImplementation(async (key) => (missing.includes(key) ? null : RECTS[key]));
}

const renderGuide = (onFinish = jest.fn(), onStartTour = jest.fn()) =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <HomeGuide visible onFinish={onFinish} onStartTour={onStartTour} />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  setTargets();
});

describe('HomeGuide', () => {
  it('welcomes first and finishes when skipped', async () => {
    const onFinish = jest.fn();
    await renderGuide(onFinish);

    expect(screen.getByText('기웃에 오신 걸 환영해요!')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('건너뛰기'));

    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('walks through the four places and finishes on the last one', async () => {
    const onFinish = jest.fn();
    const onStartTour = jest.fn();
    await renderGuide(onFinish, onStartTour);

    await fireEvent.press(screen.getByLabelText('둘러보기'));
    expect(onStartTour).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('일주일 안에 마감되는 공모전을 먼저 보여드려요.')).toBeTruthy();
    expect(screen.getByText('1 / 4')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('다음'));
    expect(
      await screen.findByText('공모전, 경진대회처럼 원하는 분야를 눌러 둘러보세요.'),
    ).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('다음'));
    expect(await screen.findByText('학과와 관심사를 보고 나와 맞는 팀원을 찾아요.')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('다음'));
    expect(await screen.findByText('내 팀과 지원 현황을 보고, 친구를 초대해요.')).toBeTruthy();
    expect(screen.getByText('4 / 4')).toBeTruthy();
    expect(onFinish).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByLabelText('시작하기'));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('skips a place that is not on the screen', async () => {
    setTargets(['home.category']);
    await renderGuide();

    await fireEvent.press(screen.getByLabelText('둘러보기'));
    await screen.findByText('1 / 4');
    await fireEvent.press(screen.getByLabelText('다음'));

    expect(await screen.findByText('3 / 4')).toBeTruthy();
  });

  it('finishes when none of the places can be found', async () => {
    setTargets(['home.deadline', 'home.category', 'tab.giuthub', 'tab.team']);
    const onFinish = jest.fn();
    await renderGuide(onFinish);

    await fireEvent.press(screen.getByLabelText('둘러보기'));

    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
  });

  it('finishes once even when the last button is pressed twice', async () => {
    const onFinish = jest.fn();
    await renderGuide(onFinish);
    await fireEvent.press(screen.getByLabelText('둘러보기'));
    for (const count of ['1 / 4', '2 / 4', '3 / 4']) {
      await screen.findByText(count);
      await fireEvent.press(screen.getByLabelText('다음'));
    }
    await screen.findByText('4 / 4');

    await fireEvent.press(screen.getByLabelText('시작하기'));
    await fireEvent.press(screen.getByLabelText('시작하기'));

    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('drops a late measurement after the guide was closed', async () => {
    let resolveMeasure: (rect: (typeof RECTS)['home.deadline']) => void = () => undefined;
    jest
      .mocked(measureGuideTarget)
      .mockImplementation(() => new Promise((resolve) => (resolveMeasure = resolve)));
    const view = await renderGuide();
    await fireEvent.press(screen.getByLabelText('둘러보기'));
    await waitFor(() => expect(measureGuideTarget).toHaveBeenCalled());

    // 재는 사이 다른 화면으로 가서 안내가 닫혔다가 다시 열려요
    const guide = (visible: boolean) => (
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <HomeGuide visible={visible} onFinish={jest.fn()} />
      </SafeAreaProvider>
    );
    await view.rerender(guide(false));
    await view.rerender(guide(true));
    await act(async () => resolveMeasure(RECTS['home.deadline']));

    expect(screen.getByText('기웃에 오신 걸 환영해요!')).toBeTruthy();
    expect(screen.queryByText('1 / 4')).toBeNull();
  });

  it('keeps a tall card inside the screen once it is drawn', async () => {
    await renderGuide();
    await fireEvent.press(screen.getByLabelText('둘러보기'));
    await screen.findByText('1 / 4');
    await fireEvent.press(screen.getByLabelText('다음'));
    await screen.findByText('2 / 4');
    const { height } = Dimensions.get('window');
    const top = () => StyleSheet.flatten(screen.getByTestId('home-guide-card').props.style).top;
    // 분야 섹션(407 + 8에서 220) 바로 아래
    expect(top()).toBe(407 + 8 + 220 + 12);

    // 글자를 키워 카드가 아래에도 위에도 들어가지 않으면, 화면 아래 끝에 맞춰 당겨요
    await fireEvent(screen.getByTestId('home-guide-card'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 350, height: height - 100 } },
    });
    expect(top()).toBe(100 - 4);
  });
});
