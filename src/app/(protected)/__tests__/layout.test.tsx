import { act } from '@testing-library/react-native';
import { Text } from 'react-native';
import { router } from 'expo-router';
import { renderRouter, screen, type RenderRouterResult } from 'expo-router/testing-library';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';

import * as ProtectedLayout from '../_layout';

jest.mock('@/push', () => ({
  usePushNotifications: jest.fn(),
  InAppNotificationHost: () => null,
  AppIconBadge: () => null,
  setAppIconBadge: jest.fn(),
}));
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('@/auth', () => ({ restoreAuthSession: jest.fn(async () => 'authenticated') }));
jest.mock('@/api/client', () => ({ addAuthExpiredHandler: () => () => {} }));

type NavState = { routes: { name: string; state?: NavState }[] };

// (protected) 스택에 쌓인 화면 이름들
function protectedStack(view: RenderRouterResult) {
  const root = view.getRouterState() as NavState | undefined;
  const app = root?.routes.find((route) => route.name === '__root')?.state;
  const group = app?.routes.find((route) => route.name === '(protected)');
  return group?.state?.routes.map((route) => route.name) ?? [];
}

const page = (label: string) =>
  function Page() {
    return <Text>{label}</Text>;
  };

// 앱의 탭 레이아웃처럼 expo-router/ui 탭으로 묶어요 (그래야 (tabs)가 하나의 화면이 돼요)
function TabsLayout() {
  return (
    <Tabs>
      <TabSlot />
      <TabList>
        <TabTrigger name="index" href="/" />
        <TabTrigger name="team" href="/team" />
      </TabList>
    </Tabs>
  );
}

// 실제 (protected) 레이아웃에 화면만 가짜로 붙여요
const routes = {
  '(protected)/_layout': ProtectedLayout,
  '(protected)/(tabs)/_layout': TabsLayout,
  '(protected)/(tabs)/index': page('홈'),
  '(protected)/(tabs)/team': page('내 팀'),
  '(protected)/team/[id]': page('팀 상세'),
  '(protected)/team/[id]/apply': page('팀 지원'),
  '(protected)/team/[id]/edit': page('팀 정보 수정'),
};

describe('ProtectedLayout', () => {
  it('puts the tabs under a screen opened straight from a link', async () => {
    const view = await renderRouter(routes, { initialUrl: '/team/5' });
    expect(await screen.findByText('팀 상세')).toBeTruthy();
    expect(protectedStack(view)).toEqual(['(tabs)', 'team/[id]']);

    // 링크로 열어도 뒤로 가면 탭 화면이 나와요
    expect(router.canGoBack()).toBe(true);
    await act(async () => router.back());
    expect(await screen.findByText('홈')).toBeTruthy();
  });

  it('closes screens opened from a link back to the team tab with dismissTo', async () => {
    // 링크로 연 팀 상세에서 지원까지 마친 상황이에요
    const view = await renderRouter(routes, { initialUrl: '/team/5' });
    await screen.findByText('팀 상세');
    await act(async () => router.push('/team/5/apply'));
    await screen.findByText('팀 지원');

    await act(async () => router.dismissTo('/team'));

    expect(await screen.findByText('내 팀')).toBeTruthy();
    // 팀 상세와 지원 화면이 모두 닫혀서, 뒤로 가도 팀 상세가 다시 나오지 않아요
    expect(protectedStack(view)).toEqual(['(tabs)']);
  });

  it('closes the edit screen and the deleted team together after deleting', async () => {
    // 링크로 연 팀 상세에서 팀 정보 수정으로 가서 팀을 지운 상황이에요 (team/[id]/edit의 dismiss(2))
    const view = await renderRouter(routes, { initialUrl: '/team/5' });
    await screen.findByText('팀 상세');
    await act(async () => router.push('/team/5/edit'));
    await screen.findByText('팀 정보 수정');

    await act(async () => router.dismiss(2));

    expect(await screen.findByText('홈')).toBeTruthy();
    expect(protectedStack(view)).toEqual(['(tabs)']);
  });
});
