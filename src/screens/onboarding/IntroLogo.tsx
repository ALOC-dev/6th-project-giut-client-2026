/**
 * 인트로 마크 — 캔버스 그대로
 *  0.00s  마크 등장 (.52s, 10px 아래·94%에서)
 *  0.10s  오른쪽 머리 / 0.20s 왼쪽 머리 톡 (1s, 72% → 106% → 100%)
 *  1.00s  왼쪽 사람 선이 그려짐 / 1.30s 오른쪽 (1.45s)
 *  2.80s  가운데 악수 선 (.9s)
 *  3.70s  악수 선이 한 번 두꺼워졌다 돌아옴 (.7s)
 * SVG 속성(선 길이·반지름)을 움직이므로 JS 드라이버로 돈다.
 */
import React, { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { color } from '@/theme';
import { EASE, bake, useReducedMotion } from './motion';
import {
  LOGO_ARM_L,
  LOGO_ARM_R,
  LOGO_HEAD_L,
  LOGO_HEAD_R,
  LOGO_SHAKE,
} from '@/components/icons/OnboardingIcons';

const ACircle = Animated.createAnimatedComponent(Circle);
const APath = Animated.createAnimatedComponent(Path);

const HEAD_SCALE = bake([0, 70, 100], [0.72, 1.06, 1], EASE.out);
const HEAD_Y = bake([0, 70, 100], [-8, 1, 0], EASE.out);
const HEAD_OP = bake([0, 70, 100], [0, 1, 1], EASE.out);
const PULSE = bake([0, 50, 100], [20, 23, 20], EASE.inOut);

export default function IntroLogo({
  width = 148,
  height = 116,
}: {
  width?: number;
  height?: number;
}) {
  const reduce = useReducedMotion();
  const [mark] = useState(() => new Animated.Value(0));
  const [headL] = useState(() => new Animated.Value(0));
  const [headR] = useState(() => new Animated.Value(0));
  const [armL] = useState(() => new Animated.Value(0));
  const [armR] = useState(() => new Animated.Value(0));
  const [shake] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const all = [mark, headL, headR, armL, armR, shake, pulse];
    if (reduce) {
      all.forEach((v) => v.setValue(1));
      pulse.setValue(0);
      return;
    }
    all.forEach((v) => v.setValue(0));
    const run = (
      v: Animated.Value,
      duration: number,
      delay: number,
      easing = EASE.out,
      native = false,
    ) => Animated.timing(v, { toValue: 1, duration, delay, easing, useNativeDriver: native });
    const a = Animated.parallel([
      run(mark, 520, 0, EASE.ease, true),
      run(headL, 1000, 200, Easing.linear),
      run(headR, 1000, 100, Easing.linear),
      run(armL, 1450, 1000),
      run(armR, 1450, 1300),
      run(shake, 900, 2800),
      run(pulse, 700, 3700, Easing.linear),
    ]);
    a.start();
    return () => a.stop();
  }, [armL, armR, headL, headR, mark, pulse, reduce, shake]);

  const head = (v: Animated.Value, c: { cx: number; cy: number; r: number }) => (
    <ACircle
      cx={c.cx}
      cy={Animated.add(c.cy, v.interpolate(HEAD_Y))}
      r={Animated.multiply(c.r, v.interpolate(HEAD_SCALE))}
      opacity={v.interpolate(HEAD_OP)}
      fill="url(#lgGrad)"
    />
  );
  const arm = (v: Animated.Value, d: string) => (
    <APath
      d={d}
      stroke="url(#lgGrad)"
      strokeWidth={20}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={[190, 190]}
      strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [190, 0] })}
      opacity={v.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] })}
    />
  );

  return (
    <Animated.View
      style={{
        width,
        height,
        opacity: mark,
        transform: [
          { translateY: mark.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
          { scale: mark.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) },
        ],
      }}
    >
      <Svg
        width={width}
        height={height}
        viewBox="8 0 176 138"
        fill="none"
        style={{ overflow: 'visible' }}
      >
        <Defs>
          <LinearGradient
            id="lgGrad"
            gradientUnits="userSpaceOnUse"
            x1="62"
            y1="20"
            x2="206"
            y2="120"
          >
            <Stop offset="0" stopColor={color.brand} />
            <Stop offset="0.52" stopColor={color.onboardingLogoGradientMiddle} />
            <Stop offset="1" stopColor={color.onboardingLogoGradientEnd} />
          </LinearGradient>
        </Defs>
        {head(headL, LOGO_HEAD_L)}
        {head(headR, LOGO_HEAD_R)}
        {arm(armL, LOGO_ARM_L)}
        {arm(armR, LOGO_ARM_R)}
        <APath
          d={LOGO_SHAKE}
          stroke="url(#lgGrad)"
          strokeWidth={pulse.interpolate(PULSE)}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={[60, 60]}
          strokeDashoffset={shake.interpolate({ inputRange: [0, 1], outputRange: [60, 0] })}
          opacity={shake}
        />
      </Svg>
    </Animated.View>
  );
}
