import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { color, radius, shadow, useMotion } from '@/theme';

// 카드가 제자리에서 위아래로 천천히 떠올랐다 내려와요
const FLOAT_HALF_MS = 1700; // 올라가는 데 1.7초, 내려오는 데 1.7초
const FLOAT_EASE = Easing.bezierFn(0.42, 0, 0.58, 1);
const FLOAT_RISE = 12;
// 카드 아래 바닥에 깔리는 그림자. 카드가 떠오르면 작고 옅어져요
const FLOOR = { height: 36, gap: 14 } as const;

export function FloatingCard({ children }: { children: ReactNode }) {
  const { reduced } = useMotion();
  const float = useSharedValue(0);

  useEffect(() => {
    // 휴대폰에서 동작 줄이기를 켰으면 움직이지 않아요
    if (reduced) {
      float.value = 0;
      return;
    }
    float.value = withRepeat(
      withTiming(1, { duration: FLOAT_HALF_MS, easing: FLOAT_EASE }),
      -1,
      true,
    );
    return () => cancelAnimation(float);
  }, [float, reduced]);

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -FLOAT_RISE * float.value }],
  }));

  const floorStyle = useAnimatedStyle(() => ({
    opacity: interpolate(float.value, [0, 1], [0.22, 0.1]),
    transform: [{ scale: interpolate(float.value, [0, 1], [1, 0.8]) }],
  }));

  return (
    <View>
      <Animated.View pointerEvents="none" style={[S.floor, floorStyle]}>
        <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id="sharedProfileFloor" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor={color.inviteEnvelopeShadow} stopOpacity={1} />
              <Stop offset="0.45" stopColor={color.inviteEnvelopeShadow} stopOpacity={0.8} />
              <Stop offset="1" stopColor={color.inviteEnvelopeShadow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={50} cy={50} rx={50} ry={50} fill="url(#sharedProfileFloor)" />
        </Svg>
      </Animated.View>
      <Animated.View style={[S.card, floatStyle]}>{children}</Animated.View>
    </View>
  );
}

const S = StyleSheet.create({
  // 카드 모양을 따라 퍼지는 그림자. 모서리는 프로필 카드와 같아요
  card: {
    ...shadow.raised,
    borderRadius: radius['2xl'],
    borderCurve: 'continuous',
  },
  floor: {
    position: 'absolute',
    top: '100%',
    left: '10%',
    right: '10%',
    height: FLOOR.height,
    marginTop: FLOOR.gap,
  },
});
