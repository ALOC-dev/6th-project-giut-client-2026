import type { ReactNode } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui';
import { color, layout, space } from '@/theme';

import { VerifyLockCard } from './VerifyLockCard';

// 기웃허브 탭의 실제 제목에 있는 로고와 같은 크기
const SYMBOL_SIZE = { width: 30, height: 26 };

type LockedTabKey = 'team' | 'hub' | 'chat' | 'my';

// 흐리게 만들어 둔 배경 그림. 실시간으로 흐리게 하려면 네이티브 패키지가 필요해서 그림을 써요
const BACKGROUNDS: Record<LockedTabKey, ImageSourcePropType> = {
  team: require('../../assets/images/locked/team.jpg'),
  hub: require('../../assets/images/locked/hub.jpg'),
  chat: require('../../assets/images/locked/chat.jpg'),
  my: require('../../assets/images/locked/my.jpg'),
};

type LockedTabProps = {
  tab: LockedTabKey;
  header: ReactNode; // 상태바 여백까지 포함해요
};

// 학생 인증 전의 탭 화면: 제목은 그대로 두고, 흐린 배경 위에 안내 카드를 띄워요
export function LockedTab({ tab, header }: LockedTabProps) {
  return (
    <View style={S.screen}>
      {header}
      <View style={S.body}>
        <Image
          source={BACKGROUNDS[tab]}
          accessible={false}
          resizeMode="cover"
          style={S.background}
        />
        <VerifyLockCard style={S.card} />
      </View>
    </View>
  );
}

// 내 팀, 채팅 탭의 글자 제목
export function LockedTabTitle({ title }: { title: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top }}>
      <View style={S.titleBar}>
        <Text variant="titleXl" accessibilityRole="header">
          {title}
        </Text>
      </View>
    </View>
  );
}

// 기웃허브 탭의 로고 제목
export function LockedHubTitle() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top }}>
      <View style={[S.titleBar, S.hubTitleBar]}>
        <Text variant="displayNumber" color="brand" accessibilityRole="header">
          기웃허브
        </Text>
        <Image
          source={require('../../assets/images/giut-symbol.png')}
          accessible={false}
          resizeMode="contain"
          style={S.symbol}
        />
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.surface },
  body: { flex: 1, overflow: 'hidden' },
  background: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  card: { position: 'absolute', top: '30%', left: space[4], right: space[4] },
  titleBar: {
    height: layout.appHeaderHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1.5],
    paddingHorizontal: space[5],
  },
  // 기웃허브 탭의 실제 제목 줄과 같은 높이와 여백
  hubTitleBar: { height: 50, gap: space[2], paddingHorizontal: space[4] },
  symbol: SYMBOL_SIZE,
});
