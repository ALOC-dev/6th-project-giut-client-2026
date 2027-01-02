import { useState } from 'react';
import { router, type Href } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs, useTabTrigger } from 'expo-router/ui';
import { View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAIN_TAB_ITEMS, type MainTabKey } from '@/components/navigation/mainTabItems';
import { BottomNavigation } from '@/components/ui';
import { useChatUnreadBadge } from '@/screens/chat';
import { guideTargetRef } from '@/screens/home-guide/guideTargets';
import { color, layout, space } from '@/theme';

// 홈 첫 방문 안내가 짚는 탭
const GUIDE_TAB_REFS = {
  giuthub: guideTargetRef('tab.giuthub'),
  team: guideTargetRef('tab.team'),
};

const TAB_PATHS: Record<MainTabKey, Href> = {
  home: '/',
  team: '/team',
  giuthub: '/giuthub',
  chat: '/chat',
  my: '/my',
};

// 지금 열린 탭은 주소가 아니라 탭 화면의 상태로 알아내요
// 주소로 찾으면 채팅방 같은 상세 화면이 위에 떠 있는 동안 홈으로 바뀌어서, 쓸어서 뒤로 갈 때 홈이 선택돼 보여요
// 탭 상태는 Tabs 안쪽에서만 읽을 수 있어서 따로 나눴어요
function MainBottomNavigation() {
  const { getTrigger } = useTabTrigger({ name: 'home' });
  const chatUnread = useChatUnreadBadge();
  const currentTab = MAIN_TAB_ITEMS.find(({ key }) => getTrigger(key)?.isFocused)?.key ?? 'home';

  return (
    <BottomNavigation
      items={MAIN_TAB_ITEMS}
      value={currentTab}
      style={{ marginHorizontal: space[6] }}
      tabRefs={GUIDE_TAB_REFS}
      badges={{ chat: chatUnread }}
      onChange={(key) => router.navigate(TAB_PATHS[key as MainTabKey])}
    />
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomNavigationOffset = Math.max(insets.bottom - space[4], 0);
  const [bottomNavigationHeight, setBottomNavigationHeight] = useState(
    layout.bottomNavigationMinHeight + bottomNavigationOffset,
  );

  const handleBottomNavigationLayout = (event: LayoutChangeEvent) => {
    setBottomNavigationHeight(event.nativeEvent.layout.height);
  };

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
        <MainBottomNavigation />
      </View>
    </Tabs>
  );
}
