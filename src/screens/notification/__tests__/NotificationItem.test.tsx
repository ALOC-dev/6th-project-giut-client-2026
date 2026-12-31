import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { color } from '@/theme';

import type { AppNotification } from '../notification';
import { NotificationItem } from '../NotificationItem';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

// 2026-12-29 오후 3시
const NOW = new Date(2026, 11, 29, 15, 0);

const notification = (overrides: Partial<AppNotification> = {}): AppNotification => ({
  id: 9,
  type: 'TEAM_APPLICATION_RECEIVED',
  title: '이하은님이 내 팀에 지원했어요',
  body: '내 팀 · 청년 정책 숏폼 영상 공모전',
  actionPath: '/team/16',
  payload: {},
  read: false,
  readAt: null,
  createdAt: new Date(NOW.getTime() - 5 * 60_000).toISOString(),
  ...overrides,
});

describe('NotificationItem', () => {
  it('shows the kind, time, title, body and the unread state', async () => {
    const { getByText, getByLabelText } = await render(
      <NotificationItem notification={notification()} now={NOW} responded={false} />,
    );

    expect(getByText('내 팀 지원자')).toBeTruthy();
    expect(getByText('5분 전')).toBeTruthy();
    expect(getByText('이하은님이 내 팀에 지원했어요')).toBeTruthy();
    expect(getByText('내 팀 · 청년 정책 숏폼 영상 공모전')).toBeTruthy();
    expect(
      getByLabelText(
        '내 팀 지원자, 이하은님이 내 팀에 지원했어요, 내 팀 · 청년 정책 숏폼 영상 공모전, 5분 전, 안 읽음',
      ),
    ).toBeTruthy();
  });

  it('colors the deadline kind name black like the design', async () => {
    const { getByText } = await render(
      <NotificationItem
        notification={notification({ type: 'COMPETITION_DEADLINE_SOON', title: '마감 알림' })}
        now={NOW}
        responded={false}
      />,
    );

    expect(StyleSheet.flatten(getByText('스크랩한 공모전').props.style).color).toBe(color.ink);
  });

  it('opens the notification when pressed', async () => {
    const onPress = jest.fn();
    const item = notification({ read: true });
    const { getByRole } = await render(
      <NotificationItem notification={item} now={NOW} responded={false} onPress={onPress} />,
    );

    await fireEvent.press(
      getByRole('button', {
        name: '내 팀 지원자, 이하은님이 내 팀에 지원했어요, 내 팀 · 청년 정책 숏폼 영상 공모전, 5분 전',
      }),
    );

    expect(onPress).toHaveBeenCalledWith(item);
  });

  it('sends accept and reject for applicants', async () => {
    const onRespond = jest.fn();
    const item = notification();
    const { getByRole } = await render(
      <NotificationItem notification={item} now={NOW} responded={false} onRespond={onRespond} />,
    );

    await fireEvent.press(getByRole('button', { name: '수락하기' }));
    await fireEvent.press(getByRole('button', { name: '거절' }));

    expect(onRespond.mock.calls).toEqual([
      [item, 'ACCEPT'],
      [item, 'REJECT'],
    ]);
  });

  it('hides the buttons once answered, and for kinds without them', async () => {
    const { queryByRole, rerender } = await render(
      <NotificationItem notification={notification()} now={NOW} responded onRespond={jest.fn()} />,
    );
    expect(queryByRole('button', { name: '수락하기' })).toBeNull();

    await rerender(
      <NotificationItem
        notification={notification({ type: 'TEAM_APPLICATION_ACCEPTED' })}
        now={NOW}
        responded={false}
        onRespond={jest.fn()}
      />,
    );
    expect(queryByRole('button', { name: '수락하기' })).toBeNull();
  });

  it.each([
    ['ACCEPT', '수락했어요'],
    ['REJECT', '거절했어요'],
    ['UNAVAILABLE', '이미 처리된 요청이에요'],
  ] as const)('shows what I answered (%s) where the buttons were', async (result, text) => {
    const { getByText, queryByRole } = await render(
      <NotificationItem
        notification={notification()}
        now={NOW}
        responded
        result={result}
        onRespond={jest.fn()}
      />,
    );

    expect(getByText(text)).toBeTruthy();
    expect(queryByRole('button', { name: '수락하기' })).toBeNull();
  });
});
