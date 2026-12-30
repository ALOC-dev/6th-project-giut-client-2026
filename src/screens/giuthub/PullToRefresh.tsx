import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useNativeGesture, usePanGesture } from 'react-native-gesture-handler';
import Reanimated, {
  Easing as ReanimatedEasing,
  scrollTo,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type AnimatedRef,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/ui';
import { color, radius, space, useMotion } from '@/theme';

import { Handshake } from './HubLoading';
import {
  PULL_ART_HEIGHT,
  PULL_ART_WIDTH,
  PULL_PADDING_BOTTOM,
  PULL_VIEWBOX,
  REFRESH_HEIGHT,
  REFRESH_THRESHOLD,
  TOP_TOLERANCE,
  toCardGap,
  toFillHeight,
  toPullDistance,
} from './pullMath';

const SETTLE_DURATION = 160;
const LABEL_WIDTH = 120;
const PULL_ARMS_PATH = 'M17 72 C17 44 33 37 42 49 L50 58 L58 49 C67 37 83 44 83 72';

type UsePullToRefreshOptions = {
  onRefresh?: () => void;
  onRefreshStart?: () => void;
  // 목록의 세로 스크롤 위치. 맨 위에 있을 때만 당겨져요
  scrollY: SharedValue<number>;
  // 당기는 동안 목록이 같이 움직이지 않게 맨 위에 붙잡아 둬요
  listRef: AnimatedRef<any>;
};

/**
 * 목록 맨 위에서 아래로 당기면 새로고침해요.
 * 목록 스크롤과 당기는 손가락을 동시에 인식해서, 서로 손가락을 빼앗지 않아요.
 * 목록은 bounces를 꺼야 해요. 켜면 목록도 같이 늘어나서 영역이 손가락보다 많이 내려와요.
 */
export function usePullToRefresh({
  onRefresh,
  onRefreshStart,
  scrollY,
  listRef,
}: UsePullToRefreshOptions) {
  const { reduced } = useMotion();
  const pull = useSharedValue(0);
  const tracking = useSharedValue(false);
  const anchor = useSharedValue(0);
  const readyValue = useSharedValue(false);
  const refreshingValue = useSharedValue(false);
  const [ready, setReady] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // 제스처는 화면을 그리는 쪽에서 돌아서, 최신 콜백은 ref로 읽어요
  const callbacks = useRef({ onRefresh, onRefreshStart });
  useEffect(() => {
    callbacks.current = { onRefresh, onRefreshStart };
  }, [onRefresh, onRefreshStart]);

  const startRefresh = useCallback(() => {
    setRefreshing(true);
    setReady(false);
    callbacks.current.onRefreshStart?.();
    callbacks.current.onRefresh?.();
  }, []);

  const listGesture = useNativeGesture({});
  const pullGesture = usePanGesture({
    enabled: Boolean(onRefresh),
    activeOffsetY: [-8, 8],
    failOffsetX: [-20, 20],
    simultaneousWith: listGesture,
    onActivate: () => {
      tracking.set(false);
    },
    onUpdate: (event) => {
      if (refreshingValue.get()) return;

      // 목록이 맨 위에 닿은 순간의 손가락 위치부터 당긴 거리를 재요
      if (!tracking.get()) {
        if (scrollY.get() > TOP_TOLERANCE) return;
        tracking.set(true);
        anchor.set(event.translationY);
      }

      const next = toPullDistance(event.translationY, anchor.get());
      // 다 접은 뒤 위로 스크롤하면 당기기를 끝내고, 다시 맨 위에 오면 그때부터 새로 재요
      if (next <= 0 && scrollY.get() > TOP_TOLERANCE) {
        tracking.set(false);
        pull.set(0);
        return;
      }

      pull.set(next);
      if (next > 0) scrollTo(listRef, 0, 0, false);

      const nextReady = next >= REFRESH_THRESHOLD;
      if (nextReady !== readyValue.get()) {
        readyValue.set(nextReady);
        scheduleOnRN(setReady, nextReady);
      }
    },
    onFinalize: () => {
      if (refreshingValue.get()) return;
      const pulled = tracking.get() ? pull.get() : 0;
      tracking.set(false);
      // 당기지 않고 끝난 손가락(탭, 일반 스크롤)은 할 일이 없어요
      if (pulled === 0 && pull.get() === 0) return;
      readyValue.set(false);

      if (pulled >= REFRESH_THRESHOLD) {
        refreshingValue.set(true);
        pull.set(
          reduced ? REFRESH_HEIGHT : withTiming(REFRESH_HEIGHT, { duration: SETTLE_DURATION }),
        );
        scheduleOnRN(startRefresh);
        return;
      }

      pull.set(reduced ? 0 : withTiming(0, { duration: SETTLE_DURATION }));
      scheduleOnRN(setReady, false);
    },
  });

  // 스크린리더의 새로고침 동작처럼 손가락 없이 새로고침할 때
  const refresh = useCallback(() => {
    if (!callbacks.current.onRefresh || refreshingValue.get()) return;
    refreshingValue.set(true);
    pull.set(reduced ? REFRESH_HEIGHT : withTiming(REFRESH_HEIGHT, { duration: SETTLE_DURATION }));
    startRefresh();
  }, [pull, reduced, refreshingValue, startRefresh]);

  const done = useCallback(
    (onSettled?: () => void) => {
      setRefreshing(false);
      setReady(false);
      readyValue.set(false);
      refreshingValue.set(false);
      if (reduced) {
        pull.set(0);
        onSettled?.();
        return;
      }
      pull.set(
        withTiming(0, { duration: SETTLE_DURATION }, (finished) => {
          if (finished && onSettled) scheduleOnRN(onSettled);
        }),
      );
    },
    [pull, readyValue, reduced, refreshingValue],
  );

  return {
    listGesture,
    pullGesture,
    refresh,
    done,
    indicator: { pull, ready, refreshing },
  };
}

type PullIndicatorProps = {
  pull: SharedValue<number>;
  ready: boolean;
  refreshing: boolean;
};

export function PullIndicator({ pull, ready, refreshing }: PullIndicatorProps) {
  const { reduced } = useMotion();
  const scale = useSharedValue(1);

  useEffect(() => {
    const target = ready ? 1.08 : 1;
    scale.set(
      reduced
        ? target
        : withTiming(target, {
            duration: 200,
            easing: ReanimatedEasing.bezier(0.34, 1.56, 0.64, 1),
          }),
    );
  }, [ready, reduced, scale]);

  const containerStyle = useAnimatedStyle(() => ({
    height: pull.get(),
    marginBottom: toCardGap(pull.get()),
  }));
  const fillStyle = useAnimatedStyle(() => ({ height: toFillHeight(pull.get()) }));
  const artStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Reanimated.View style={[styles.container, containerStyle]}>
      <View style={styles.content}>
        <View style={styles.slot}>
          {refreshing ? (
            <Handshake reduced={reduced} size={PULL_ART_WIDTH * 1.08} startAt={0.62 / 2.6} />
          ) : (
            <Reanimated.View style={[styles.art, artStyle]}>
              <Svg width={PULL_ART_WIDTH} height={PULL_ART_HEIGHT} viewBox={PULL_VIEWBOX}>
                <PullSymbol tone={color.brandTint} />
              </Svg>
              <Reanimated.View style={[styles.fill, fillStyle]}>
                <View style={styles.fillArt}>
                  <Svg width={PULL_ART_WIDTH} height={PULL_ART_HEIGHT} viewBox={PULL_VIEWBOX}>
                    <PullSymbol tone={color.brand} />
                  </Svg>
                </View>
              </Reanimated.View>
            </Reanimated.View>
          )}

          {!refreshing ? (
            <Text
              variant="meta"
              numberOfLines={1}
              style={[styles.label, { color: ready ? color.brand : color.textMuted }]}
            >
              {ready ? '놓으면 새로고침' : '당겨서 새로고침'}
            </Text>
          ) : null}
        </View>
      </View>
    </Reanimated.View>
  );
}

export function PullRefreshGuide({ onDismiss }: { onDismiss: () => void }) {
  const { reduced } = useMotion();
  const [entry] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const [bounce] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduced) {
      entry.setValue(1);
      bounce.setValue(0);
      return;
    }

    Animated.timing(entry, {
      toValue: 1,
      duration: 300,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(bounce, {
          toValue: 0,
          duration: 650,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(700),
      ]),
    );

    loop.start();
    return () => loop.stop();
  }, [bounce, entry, reduced]);

  const translateY = entry.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] });
  const arrowTranslateY = bounce.interpolate({ inputRange: [0, 1], outputRange: [-2, 3] });

  return (
    <Animated.View style={[styles.guide, { opacity: entry, transform: [{ translateY }] }]}>
      <Animated.View style={[styles.guideIcon, { transform: [{ translateY: arrowTranslateY }] }]}>
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" accessible={false}>
          <Path
            d="M12 4v14m0 0-5-5m5 5 5-5"
            stroke={color.brand}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>

      <View style={styles.guideText}>
        <Text variant="label">새 팀원을 다시 확인할 수 있어요</Text>
        <Text variant="caption" color="textSecondary">
          화면을 아래로 당겨 새로고침해 보세요
        </Text>
      </View>

      <Pressable
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel="새로고침 안내 닫기"
        hitSlop={space[3]}
        style={styles.guideClose}
      >
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" accessible={false}>
          <Path
            d="m7 7 10 10M17 7 7 17"
            stroke={color.textMuted}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      </Pressable>
    </Animated.View>
  );
}

function PullSymbol({ tone }: { tone: string }) {
  return (
    <>
      <Path
        d={PULL_ARMS_PATH}
        stroke={tone}
        strokeWidth={15}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Circle cx={27} cy={17} r={10.5} fill={tone} />
      <Circle cx={73} cy={17} r={10.5} fill={tone} />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  content: {
    alignItems: 'center',
    paddingBottom: PULL_PADDING_BOTTOM,
  },
  // 그림 자리. 당길 때와 새로고침할 때 모두 이 자리 가운데에 그려서, 놓아도 그림이 움직이지 않아요
  slot: {
    width: PULL_ART_WIDTH,
    height: PULL_ART_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 글자는 그림 오른쪽에 띄워서 그림이 화면 가운데에 남아요.
  // 한 줄로 둬서 조금만 당겨도 그림이 잘리지 않고 다 보여요
  label: {
    position: 'absolute',
    left: PULL_ART_WIDTH + space[2],
    width: LABEL_WIDTH,
  },
  art: {
    width: PULL_ART_WIDTH,
    height: PULL_ART_HEIGHT,
  },
  fill: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  fillArt: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: PULL_ART_WIDTH,
    height: PULL_ART_HEIGHT,
  },
  guide: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    marginBottom: space[4],
    paddingVertical: space[3],
    paddingLeft: space[3],
    paddingRight: space[2],
    borderRadius: radius.xl,
    backgroundColor: color.brandSoft,
  },
  guideIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: color.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideText: {
    flex: 1,
    minWidth: 0,
    gap: space[1],
  },
  guideClose: {
    width: 36,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
