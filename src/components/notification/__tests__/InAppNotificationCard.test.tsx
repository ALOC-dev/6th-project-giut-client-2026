import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { UserPlusIcon } from 'phosphor-react-native';
import { AccessibilityInfo } from 'react-native';

import {
  IN_APP_NOTIFICATION_MS,
  IN_APP_NOTIFICATION_SCREEN_READER_MS,
  InAppNotificationCard,
} from '../InAppNotificationCard';

const onPress = jest.fn();
const onDismiss = jest.fn();

const renderCard = () =>
  render(
    <InAppNotificationCard
      label="내 팀 지원자"
      Icon={UserPlusIcon}
      tone={{ tint: '#E6F7F0', text: '#0E7A52' }}
      title="이하은님이 내 팀에 지원했어요"
      body="청년 정책 숏폼 영상 공모전"
      topInset={47}
      onPress={onPress}
      onDismiss={onDismiss}
    />,
  );

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('InAppNotificationCard', () => {
  it('shows the kind, title and body', async () => {
    await renderCard();

    expect(screen.getByText('내 팀 지원자')).toBeTruthy();
    expect(screen.getByText('방금 전')).toBeTruthy();
    expect(screen.getByText('이하은님이 내 팀에 지원했어요')).toBeTruthy();
    expect(screen.getByText('청년 정책 숏폼 영상 공모전')).toBeTruthy();
  });

  it('opens on press and does not close by itself afterwards', async () => {
    await renderCard();

    await fireEvent.press(
      screen.getByRole('button', { name: /내 팀 지원자, 이하은님이 내 팀에 지원했어요/ }),
    );
    await act(async () => jest.advanceTimersByTime(IN_APP_NOTIFICATION_MS + 1_000));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('closes with the close button', async () => {
    await renderCard();

    await fireEvent.press(screen.getByRole('button', { name: '알림 닫기' }));
    await act(async () => jest.advanceTimersByTime(1_000));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('goes away by itself after a few seconds', async () => {
    await renderCard();

    await act(async () => jest.advanceTimersByTime(IN_APP_NOTIFICATION_MS - 100));
    expect(onDismiss).not.toHaveBeenCalled();

    await act(async () => jest.advanceTimersByTime(1_000));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('stays longer when a screen reader is on', async () => {
    jest.mocked(AccessibilityInfo.isScreenReaderEnabled).mockResolvedValue(true);
    await renderCard();

    await act(async () => jest.advanceTimersByTime(IN_APP_NOTIFICATION_MS + 1_000));
    expect(onDismiss).not.toHaveBeenCalled();

    await act(async () => jest.advanceTimersByTime(IN_APP_NOTIFICATION_SCREEN_READER_MS));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
