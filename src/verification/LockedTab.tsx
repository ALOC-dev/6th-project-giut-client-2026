import type { ReactNode } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadingView, Text } from '@/components/ui';
import { color, layout, space } from '@/theme';

import { useVerificationStatus } from './useVerificationLock';
import { VerifyLockCard } from './VerifyLockCard';

// 디자인에서 상태바 아래부터 카드까지의 거리. 헤더 높이가 달라도 네 탭의 카드가 같은 자리에 있어요
const CARD_TOP = 273;
// 배경 그림의 가로세로 비율 (390×900)
const BACKGROUND_RATIO = 390 / 900;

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

// 학생 인증이 필요한 탭. 인증 여부를 알기 전에는 내용을 띄우지 않아요
// 먼저 띄우면 인증 전인 사람에게 서버가 막은 요청의 오류 화면이 잠깐 보여요
export function VerifiedTab({ children, ...tab }: LockedTabProps & { children: ReactNode }) {
  const status = useVerificationStatus();
  if (status === 'open') return children;
  if (status === 'locked') return <LockedTab {...tab} />;
  return (
    <View style={[S.screen, tab.tab === 'team' && S.teamScreen]}>
      {tab.header}
      <LoadingView accessibilityLabel="학생 인증 확인하는 중" />
    </View>
  );
}

// 학생 인증 전의 탭 화면: 제목은 그대로 두고, 흐린 배경 위에 안내 카드를 띄워요
export function LockedTab({ tab, header }: LockedTabProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[S.screen, tab === 'team' && S.teamScreen]}>
      {header}
      <View style={S.body}>
        <Image source={BACKGROUNDS[tab]} accessible={false} style={S.background} />
      </View>
      <VerifyLockCard style={[S.card, { top: insets.top + CARD_TOP }]} />
    </View>
  );
}

// 채팅 탭의 글자 제목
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

const S = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.surface },
  teamScreen: { backgroundColor: color.surfaceSunken }, // 내 팀 화면의 회색 바탕
  body: { flex: 1, overflow: 'hidden' },
  // 글자와 카드 크기가 디자인과 같게, 화면 높이에 맞춰 늘리지 않고 위에서부터 보여줘요
  background: { width: '100%', height: undefined, aspectRatio: BACKGROUND_RATIO },
  card: { position: 'absolute', left: space[4], right: space[4] },
  titleBar: {
    height: layout.appHeaderHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[5],
  },
});
