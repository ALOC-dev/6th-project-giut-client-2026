import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Button, Press, Text } from '@/components/ui';
import { color, space, text, useMotion } from '@/theme';

import { CREW_SIZE, InviteCrew } from './InviteCrew';
import { InviteEnvelope } from './InviteEnvelope';
import type { InviteCopy, InviteView } from './teamInviteModel';

// 그림 영역. 봉투(200×144)와 바닥 그림자가 들어가는 크기이고, 합류 그림도 이 크기에 맞춰 줄여요
const ART_SIZE = 270;
const CREW_SCALE = ART_SIZE / CREW_SIZE;
const TEXT_GAP = 20;
// 닫기 버튼 크기와 안전 영역 아래 띄우는 거리
const CLOSE_SIZE = 44;
const CLOSE_TOP = 6;
const TEXT_ENTER = { delay: 600, duration: 400, easing: Easing.bezier(0.22, 1, 0.36, 1) } as const;

export type TeamInviteScreenProps = {
  view: InviteView;
  copy: InviteCopy;
  primaryLoading?: boolean;
  errorMessage?: string | null;
  onPrimary: () => void;
  onSecondary?: () => void;
  onClose: () => void;
  // 로그인 시트처럼 화면 위에 덮는 것
  children?: ReactNode;
};

export function TeamInviteScreen({
  view,
  copy,
  primaryLoading = false,
  errorMessage = null,
  onPrimary,
  onSecondary,
  onClose,
  children,
}: TeamInviteScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <View style={{ height: insets.top }} />
      <Press
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="닫기"
        style={[styles.close, { top: insets.top + CLOSE_TOP }]}
      >
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path d="M6 6l12 12M18 6L6 18" stroke={color.ink} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      </Press>

      {/* 그림과 문구를 버튼 위 빈 곳 가운데에 둬요 */}
      <View style={styles.content}>
        <View style={styles.art}>
          <InviteArt view={view} />
        </View>

        <RiseIn key={view} style={styles.copy}>
          <Text accessibilityRole="header" style={styles.title}>
            {copy.title}
          </Text>
          {copy.body ? <Text style={styles.body}>{copy.body}</Text> : null}
        </RiseIn>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space[7] }]}>
        {errorMessage ? (
          <Text variant="caption" color="danger" role="alert" style={styles.error}>
            {errorMessage}
          </Text>
        ) : null}
        <Button label={copy.primary} onPress={onPrimary} loading={primaryLoading} />
        {copy.secondary && onSecondary ? (
          <Button
            label={copy.secondary}
            variant="link"
            onPress={onSecondary}
            disabled={primaryLoading}
          />
        ) : null}
      </View>

      {children}
    </View>
  );
}

function InviteArt({ view }: { view: InviteView }) {
  if (view === 'joined') {
    return (
      <View style={{ transform: [{ scale: CREW_SCALE }] }}>
        <InviteCrew />
      </View>
    );
  }
  // 모습이 바뀌면 봉투가 다시 날아오게 key를 바꿔요
  return (
    <View style={styles.envelopeArea}>
      <InviteEnvelope
        key={view}
        torn={view === 'expired'}
        muted={view === 'expired' || view === 'unavailable' || view === 'notFound'}
      />
    </View>
  );
}

function RiseIn({ children, style }: { children: ReactNode; style?: object }) {
  const { reduced } = useMotion();
  const [progress] = useState(() => new Animated.Value(reduced ? 1 : 0));

  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      ...TEXT_ENTER,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, reduced]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.surface },
  close: {
    position: 'absolute',
    zIndex: 5,
    right: space[2],
    width: CLOSE_SIZE,
    height: CLOSE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    // 닫기 버튼 줄만큼 띄워요
    paddingTop: CLOSE_TOP + CLOSE_SIZE,
  },
  art: {
    height: ART_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  envelopeArea: {
    width: ART_SIZE,
    height: ART_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    marginTop: TEXT_GAP,
    paddingHorizontal: space[6],
  },
  title: {
    ...text.inviteTitle,
    color: color.ink,
    textAlign: 'center',
  },
  body: {
    ...text.inviteBody,
    color: color.textMuted,
    textAlign: 'center',
    marginTop: space[3],
  },
  footer: {
    paddingHorizontal: space[5],
    gap: space[2],
  },
  error: { textAlign: 'center' },
});
