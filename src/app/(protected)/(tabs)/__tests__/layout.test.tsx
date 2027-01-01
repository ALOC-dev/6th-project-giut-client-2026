import { act } from '@testing-library/react-native';
import { router, Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import TabsLayout from '../_layout';

// 하단 바가 어떤 탭을 선택했다고 받았는지 순서대로 모아요
const mockValues: string[] = [];
jest.mock('@/components/ui', () => ({
  BottomNavigation: ({ value }: { value: string }) => {
    mockValues.push(value);
    return null;
  },
}));

const Empty = () => null;
const renderApp = (initialUrl: string) =>
  renderRouter(
    {
      _layout: {
        unstable_settings: { anchor: '(tabs)' },
        default: () => <Stack />,
      },
      '(tabs)/_layout': TabsLayout,
      '(tabs)/index': Empty,
      '(tabs)/team': Empty,
      '(tabs)/giuthub': Empty,
      '(tabs)/chat': Empty,
      '(tabs)/my': Empty,
      '(tabs)/contest': Empty,
      'chat/[id]': Empty,
      'profile/[userId]': Empty,
    },
    { initialUrl },
  );
const go = (move: () => void) => act(async () => move());
const selected = () => mockValues[mockValues.length - 1];

beforeEach(() => {
  mockValues.length = 0;
});

describe('하단 바 선택 탭', () => {
  it.each([
    ['chat', '/chat', '/chat/5'],
    ['giuthub', '/giuthub', '/profile/7'],
  ] as const)('%s 탭에서 상세를 보고 돌아와도 계속 그 탭이에요', async (tab, tabUrl, detailUrl) => {
    await renderApp('/');
    expect(selected()).toBe('home');

    await go(() => router.navigate(tabUrl));
    expect(selected()).toBe(tab);

    mockValues.length = 0;
    await go(() => router.push(detailUrl));
    await go(() => router.back());

    expect(mockValues.every((value) => value === tab)).toBe(true);
    await go(() => router.navigate('/my'));
    expect(selected()).toBe('my');
  });

  it('하단 바에 없는 공모전 목록에서는 홈이에요', async () => {
    await renderApp('/chat');
    await go(() => router.navigate('/contest'));

    expect(selected()).toBe('home');
  });
});
