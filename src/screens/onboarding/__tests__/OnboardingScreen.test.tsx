import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { DemoScreens } from '../demo/DemoScreens';
import OnboardingScreen from '../OnboardingScreen';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn(() => Promise.resolve()), removeItem: jest.fn() },
}));

const SEEN_KEY = '@giut/onboarding-intro-seen';
const INTRO_MS = 7400;
const startButton = () => screen.getByRole('button', { name: '기웃 시작하기', hidden: true });

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
});
afterEach(() => {
  jest.useRealTimers();
});

describe('OnboardingScreen intro', () => {
  it('plays the intro on the first launch without a skip button and remembers it', async () => {
    jest.mocked(AsyncStorage.getItem).mockResolvedValue(null);
    await render(<OnboardingScreen onKakao={jest.fn()} />);

    expect(startButton()).toBeDisabled();
    expect(screen.queryByText('탭해서 건너뛰기')).toBeNull();
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(INTRO_MS);
    });

    expect(startButton()).toBeEnabled();
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(SEEN_KEY, 'true');
  });

  it('starts without the intro once it has been seen', async () => {
    jest.mocked(AsyncStorage.getItem).mockResolvedValue('true');
    await render(<OnboardingScreen onKakao={jest.fn()} />);

    expect(startButton()).toBeEnabled();
  });

  it('starts without the intro when the record cannot be read', async () => {
    jest.mocked(AsyncStorage.getItem).mockRejectedValue(new Error('failed'));
    await render(<OnboardingScreen onKakao={jest.fn()} />);

    expect(startButton()).toBeEnabled();
  });
});

describe('DemoScreens', () => {
  it('keeps the sample deadline on today even when the app stays open overnight', async () => {
    jest.setSystemTime(Date.now() + 3 * 24 * 60 * 60 * 1000);
    await render(<DemoScreens page="contests" tab="home" width={234} />);

    expect(screen.getByText('오늘 마감', { includeHiddenElements: true })).toBeTruthy();
  });

  it.each([
    ['home', '분야별로 둘러보기'],
    ['contests', '마감 임박 순'],
    ['hub', '이루매1'],
  ] as const)('shows the %s screen', async (page, label) => {
    await render(<DemoScreens page={page} tab="home" width={234} />);

    expect(screen.getByText(label, { includeHiddenElements: true })).toBeTruthy();
  });
});
