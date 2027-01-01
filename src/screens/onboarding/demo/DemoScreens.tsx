import { StyleSheet, View, type ViewStyle } from 'react-native';

import type { MainTabKey } from '@/components/navigation/mainTabItems';
import { color, layout, radius, space } from '@/theme';

import { ContestDemo } from './ContestDemo';
import { DemoNavigation } from './DemoParts';
import { HomeDemo } from './HomeDemo';
import { HubDemo } from './HubDemo';
import { DemoScaleContext, scaleStyle } from './scale';
import { DEMO_SCREEN_HEIGHT, DEMO_SCREEN_WIDTH } from './size';

const NAV_BOTTOM = 18;

export type DemoPage = 'home' | 'contests' | 'hub';

/** 휴대폰 미리보기 안의 화면. 보기만 하는 그림이라 누르거나 스크린리더로 읽을 수 없어요. */
export function DemoScreens({
  page,
  tab,
  width,
}: {
  page: DemoPage;
  tab: MainTabKey;
  width: number; // 미리보기 화면의 너비
}) {
  const k = width / DEMO_SCREEN_WIDTH;
  return (
    <DemoScaleContext.Provider value={k}>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={scaleStyle<ViewStyle>(styles.screen, k)}
      >
        <View style={scaleStyle<ViewStyle>(styles.page, k)}>
          {page === 'home' && <HomeDemo />}
          {page === 'contests' && <ContestDemo />}
          {page === 'hub' && <HubDemo />}
        </View>
        <View style={scaleStyle<ViewStyle>(styles.navigation, k)}>
          <DemoNavigation tab={tab} />
        </View>
        <View style={scaleStyle<ViewStyle>(styles.homeIndicator, k)} />
      </View>
    </DemoScaleContext.Provider>
  );
}

const styles = StyleSheet.create({
  screen: {
    width: DEMO_SCREEN_WIDTH,
    height: DEMO_SCREEN_HEIGHT,
    overflow: 'hidden',
    backgroundColor: color.surface,
  },
  page: {
    height: DEMO_SCREEN_HEIGHT - layout.bottomNavigationMinHeight - NAV_BOTTOM,
    overflow: 'hidden',
  },
  navigation: { position: 'absolute', left: 0, right: 0, bottom: NAV_BOTTOM },
  homeIndicator: {
    position: 'absolute',
    bottom: space[2],
    alignSelf: 'center',
    width: 134,
    height: 5,
    borderRadius: radius.full,
    backgroundColor: color.ink,
  },
});
