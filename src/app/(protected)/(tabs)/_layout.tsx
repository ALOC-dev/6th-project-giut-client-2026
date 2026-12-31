import { useState } from 'react';
import { router, usePathname, type Href } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomNavigation, type BottomNavigationItem } from '@/components/ui';
import { guideTargetRef } from '@/screens/home-guide/guideTargets';
import { color, layout, space } from '@/theme';

type TabKey = 'home' | 'team' | 'giuthub' | 'chat' | 'my';

const TAB_ITEMS = [
  {
    key: 'home',
    label: '홈',
    icon: { ios: 'house', android: 'home', web: 'home' },
    activeIcon: { ios: 'house.fill', android: 'home', web: 'home' },
  },
  {
    key: 'team',
    label: '팀',
    icon: { phosphor: 'circles-three' },
  },
  {
    key: 'giuthub',
    label: '기웃허브',
    icon: { image: require('../../../../assets/images/giut-symbol.png') },
  },
  {
    key: 'chat',
    label: '채팅',
    icon: { ios: 'text.bubble', android: 'chat', web: 'chat' },
    activeIcon: { ios: 'text.bubble.fill', android: 'chat', web: 'chat' },
  },
  {
    key: 'my',
    label: '마이',
    icon: { ios: 'person', android: 'person_outline', web: 'person_outline' },
    activeIcon: { ios: 'person.fill', android: 'person', web: 'person' },
  },
] satisfies BottomNavigationItem[];

// 홈 첫 방문 안내가 짚는 탭
const GUIDE_TAB_REFS = {
  giuthub: guideTargetRef('tab.giuthub'),
  team: guideTargetRef('tab.team'),
};

const TAB_PATHS: Record<TabKey, Href> = {
  home: '/',
  team: '/team',
  giuthub: '/giuthub',
  chat: '/chat',
  my: '/my',
};

export default function TabsLayout() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const bottomNavigationOffset = Math.max(insets.bottom - space[4], 0);
  const [bottomNavigationHeight, setBottomNavigationHeight] = useState(
    layout.bottomNavigationMinHeight + bottomNavigationOffset,
  );

  const handleBottomNavigationLayout = (event: LayoutChangeEvent) => {
    setBottomNavigationHeight(event.nativeEvent.layout.height);
  };

  const currentTab =
    (Object.keys(TAB_PATHS) as TabKey[]).find((key) => TAB_PATHS[key] === pathname) ?? 'home';

  return (
    <Tabs style={{ flex: 1, backgroundColor: color.surface }}>
      <View
        style={{
          flex: 1,
          paddingBottom: bottomNavigationHeight,
          backgroundColor: color.surface,
        }}
      >
        <TabSlot />
      </View>

      <TabList style={{ display: 'none' }}>
        <TabTrigger name="home" href="/" />
        <TabTrigger name="team" href="/team" />
        <TabTrigger name="giuthub" href="/giuthub" />
        <TabTrigger name="chat" href="/chat" />
        <TabTrigger name="my" href="/my" />
        <TabTrigger name="contest" href="/contest" />
      </TabList>

      <View
        pointerEvents="box-none"
        onLayout={handleBottomNavigationLayout}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingBottom: bottomNavigationOffset,
        }}
      >
        <BottomNavigation
          items={TAB_ITEMS}
          value={currentTab}
          style={{ marginHorizontal: space[6] }}
          tabRefs={GUIDE_TAB_REFS}
          onChange={(key) => router.navigate(TAB_PATHS[key as TabKey])}
        />
      </View>
    </Tabs>
  );
}
