import React, { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import { color, radius, shadow } from '@/theme';
import { EASE, useLoop, useReducedMotion, bake } from './motion';
import { Cursor } from '@/components/icons';
import { DemoScreens, type DemoPage } from './demo/DemoScreens';

const PHASES = [1600, 1300, 420, 1900, 1100, 420, 1300, 1300, 420, 1900, 1100, 420];
// 커서가 가리키는 곳: 홈의 공모전 분야(318, 33) → 홈 탭(500, 41) → 기웃허브 탭(500, 128) → 홈 탭
const CUR_TOP = [200, 318, 318, 318, 500, 500, 500, 500, 500, 500, 500, 500];
const CUR_LEFT = [170, 33, 33, 33, 41, 41, 41, 128, 128, 128, 41, 41];
const CLICK = [2, 5, 8, 11];
const pageOf = (p: number): DemoPage => (p >= 3 && p <= 5 ? 'contests' : p >= 9 ? 'hub' : 'home');

const FLOAT = bake([0, 50, 100], [5, -9, 5], EASE.inOut);
const DEFAULT_DISPLAY_SCALE = 0.9;
const POINTER_SHADOW = {
  shadowColor: color.ink,
  shadowOpacity: 0.28,
  shadowRadius: 2.5,
  shadowOffset: { width: 0, height: 4 },
};

export const PHONE_W = 276;
export const PHONE_H = 556;
const BORDER = 8;
const INNER_W = PHONE_W - BORDER * 2;

export default function DemoPhone({
  running,
  displayScale = DEFAULT_DISPLAY_SCALE,
}: {
  running: boolean;
  displayScale?: number;
}) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!running || reduce !== false) return;
    timer.current = setTimeout(() => setPhase((phase + 1) % PHASES.length), PHASES[phase]);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [phase, running, reduce]);

  const page = pageOf(phase);
  // 탭을 누르는 순간(8: 기웃허브, 11: 홈) 화면보다 먼저 선택 표시가 옮겨 가요
  const tab = phase >= 8 && phase <= 10 ? 'giuthub' : 'home';

  const float = useLoop(6000);
  // transform으로 줄이면 아이폰에서 글자가 거칠어져서 크기 자체를 줄여요
  const k = displayScale;

  return (
    <Animated.View
      style={{
        width: PHONE_W * k,
        height: PHONE_H * k,
        borderRadius: radius.onboardingPhone * k,
        backgroundColor: color.surface,
        zIndex: 1,
        ...shadow.onboardingPhone,
        transform: [{ translateY: float.interpolate(FLOAT) }],
      }}
    >
      <View
        style={{
          width: PHONE_W * k,
          height: PHONE_H * k,
          borderRadius: radius.onboardingPhone * k,
          borderWidth: BORDER * k,
          borderColor: color.onboardingPhoneFrame,
          backgroundColor: color.surface,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            position: 'absolute',
            zIndex: 10,
            top: 7 * k,
            left: ((INNER_W - 64) / 2) * k,
            width: 64 * k,
            height: 6 * k,
            borderRadius: 3,
            backgroundColor: color.onboardingPhoneFrame,
          }}
        />

        <DemoScreens page={page} tab={tab} width={INNER_W * k} />

        <PointerCursor
          top={CUR_TOP[phase] * k}
          left={CUR_LEFT[phase] * k}
          clicking={CLICK.includes(phase)}
          scale={k}
        />
      </View>
    </Animated.View>
  );
}

function PointerCursor({
  top,
  left,
  clicking,
  scale,
}: {
  top: number;
  left: number;
  clicking: boolean;
  scale: number;
}) {
  const [x] = useState(() => new Animated.Value(left));
  const [y] = useState(() => new Animated.Value(top));
  useEffect(() => {
    Animated.parallel([
      Animated.timing(x, { toValue: left, duration: 880, easing: EASE.out, useNativeDriver: true }),
      Animated.timing(y, { toValue: top, duration: 880, easing: EASE.out, useNativeDriver: true }),
    ]).start();
  }, [left, top, x, y]);
  const [press] = useState(() => new Animated.Value(0));
  const [ripple] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(press, {
      toValue: clicking ? 1 : 0,
      duration: 130,
      easing: EASE.ease,
      useNativeDriver: true,
    }).start();
    if (clicking) {
      ripple.setValue(0);
      Animated.timing(ripple, {
        toValue: 1,
        duration: 180,
        easing: EASE.out,
        useNativeDriver: true,
      }).start();
    }
  }, [clicking, press, ripple]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        zIndex: 12,
        width: 22 * scale,
        height: 27 * scale,
        ...POINTER_SHADOW,
        transform: [{ translateX: x }, { translateY: y }],
      }}
    >
      <Animated.View
        style={{
          transformOrigin: '2px 2px',
          transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.9] }) }],
        }}
      >
        <Cursor scale={scale} />
      </Animated.View>
      {clicking && (
        <Animated.View
          style={{
            position: 'absolute',
            top: -5 * scale,
            left: -5 * scale,
            width: 14 * scale,
            height: 14 * scale,
            borderRadius: 7 * scale,
            borderWidth: 1.5,
            borderColor: color.onboardingPointerRing,
            opacity: ripple.interpolate({ inputRange: [0, 0.28, 1], outputRange: [0, 0.72, 0] }),
            transform: [
              { scale: ripple.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1.15] }) },
            ],
          }}
        />
      )}
    </Animated.View>
  );
}
