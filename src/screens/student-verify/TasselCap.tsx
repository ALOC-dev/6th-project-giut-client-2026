import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import { color, useMotion } from '@/theme';

const SIZE = 176;
const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);
const EASE_IN_OUT = Easing.bezier(0.42, 0, 0.58, 1);
const CAP_MOTION = {
  float: { delay: 1800, duration: 4000 },
  halo: { duration: 800 },
  rise: { delay: 100, duration: 500 },
  swing: { delay: 500, duration: 2000 },
  spark: { delay: 1150, duration: 700 },
} as const;

function bake(pct: number[], values: number[], easing: (value: number) => number, steps = 12) {
  const inputRange = [0];
  const outputRange = [values[0]];
  for (let index = 0; index < pct.length - 1; index += 1) {
    for (let step = 1; step <= steps; step += 1) {
      const progress = step / steps;
      inputRange.push((pct[index] + progress * (pct[index + 1] - pct[index])) / 100);
      outputRange.push(values[index] + (values[index + 1] - values[index]) * easing(progress));
    }
  }
  return { inputRange, outputRange };
}

const SWING = bake([0, 14, 30, 46, 62, 78, 100], [0, 42, -32, 22, -13, 6, 0], EASE_IN_OUT);
const ROCK = bake([0, 14, 30, 46, 100], [0, -3, 2, -1, 0], EASE_IN_OUT);
const FLOAT = bake([0, 50, 100], [0, -4, 0], EASE_IN_OUT);
const SPARK_OPACITY = bake([0, 35, 100], [0, 1, 0], EASE_OUT);
const SPARK_Y = bake([0, 100], [16, -10], EASE_OUT);
const SPARK_SCALE = bake([0, 100], [0.4, 1], EASE_OUT);

function degrees(range: { inputRange: number[]; outputRange: number[] }) {
  return {
    inputRange: range.inputRange,
    outputRange: range.outputRange.map((degree) => `${degree}deg`),
  };
}

export default function TasselCap() {
  const { reduced } = useMotion();
  const [halo] = useState(() => new Animated.Value(0));
  const [rise] = useState(() => new Animated.Value(0));
  const [swing] = useState(() => new Animated.Value(0));
  const [spark] = useState(() => new Animated.Value(0));
  const [float] = useState(() => new Animated.Value(0));
  const rays = useMemo(() => [0, 60, 120, 180, 240, 300], []);

  useEffect(() => {
    const values = [halo, rise, swing, spark, float];
    if (reduced) {
      halo.setValue(1);
      rise.setValue(1);
      swing.setValue(1);
      spark.setValue(1);
      float.setValue(0);
      return;
    }

    values.forEach((value) => value.setValue(0));
    const floating = Animated.loop(
      Animated.timing(float, {
        toValue: 1,
        duration: CAP_MOTION.float.duration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const entrance = Animated.parallel([
      Animated.timing(halo, {
        toValue: 1,
        duration: CAP_MOTION.halo.duration,
        easing: EASE_OUT,
        useNativeDriver: true,
      }),
      Animated.timing(rise, {
        toValue: 1,
        duration: CAP_MOTION.rise.duration,
        delay: CAP_MOTION.rise.delay,
        easing: Easing.bezier(0.3, 1, 0.5, 1),
        useNativeDriver: true,
      }),
      Animated.timing(swing, {
        toValue: 1,
        duration: CAP_MOTION.swing.duration,
        delay: CAP_MOTION.swing.delay,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      Animated.timing(spark, {
        toValue: 1,
        duration: CAP_MOTION.spark.duration,
        delay: CAP_MOTION.spark.delay,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ]);

    entrance.start();
    const floatTimer = setTimeout(() => floating.start(), CAP_MOTION.float.delay);
    return () => {
      entrance.stop();
      floating.stop();
      clearTimeout(floatTimer);
    };
  }, [float, halo, reduced, rise, spark, swing]);

  return (
    <Animated.View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        width: SIZE,
        height: SIZE,
        transform: [{ translateY: float.interpolate(FLOAT) }],
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          left: -40,
          top: -40,
          width: SIZE + 80,
          height: SIZE + 80,
          opacity: halo,
          transform: [{ scale: halo.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
        }}
      >
        <Svg width={SIZE + 80} height={SIZE + 80}>
          <Defs>
            <RadialGradient id="studentCapGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={color.brand} stopOpacity="0.2" />
              <Stop offset="0.55" stopColor={color.brand} stopOpacity="0.08" />
              <Stop offset="1" stopColor={color.brand} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle
            cx={(SIZE + 80) / 2}
            cy={(SIZE + 80) / 2}
            r={(SIZE + 80) / 2}
            fill="url(#studentCapGlow)"
          />
        </Svg>
      </Animated.View>

      {rays.map((rotation, index) => (
        <View
          key={rotation}
          style={{
            position: 'absolute',
            left: SIZE / 2,
            top: SIZE / 2,
            width: 0,
            height: 0,
            transform: [{ rotate: `${rotation}deg` }],
          }}
        >
          <Animated.View
            style={{
              position: 'absolute',
              left: -3,
              top: -88,
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: index % 2 ? color.brandBorder : color.brand,
              opacity: spark.interpolate(SPARK_OPACITY),
              transform: [
                { translateY: spark.interpolate(SPARK_Y) },
                { scale: spark.interpolate(SPARK_SCALE) },
              ],
            }}
          />
        </View>
      ))}

      <Animated.View
        style={{
          position: 'absolute',
          left: 28,
          top: 38,
          width: 120,
          height: 90,
          opacity: rise,
          transform: [
            { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
            { scale: rise.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) },
          ],
        }}
      >
        <Animated.View
          style={{
            width: 120,
            height: 90,
            transformOrigin: '50% 40%',
            transform: [{ rotate: swing.interpolate(degrees(ROCK)) }],
          }}
        >
          <Svg
            width={120}
            height={90}
            viewBox="0 0 120 90"
            fill="none"
            style={{ position: 'absolute' }}
          >
            <Path d="M30 40v22c0 8 13.4 14 30 14s30-6 30-14V40" fill={color.ink} />
            <Path d="M60 8L114 30 60 52 6 30z" fill={color.textBody} />
            <Path
              d="M60 11.5L105.5 30"
              stroke={color.surface}
              strokeOpacity={0.12}
              strokeWidth={2}
              strokeLinecap="round"
            />
            <Circle cx={60} cy={30} r={3.5} fill={color.brand} />
          </Svg>
          <Animated.View
            style={{
              position: 'absolute',
              left: 58,
              top: 28,
              width: 40,
              height: 44,
              transformOrigin: '2px 2px',
              transform: [{ rotate: swing.interpolate(degrees(SWING)) }],
            }}
          >
            <Svg width={40} height={44} viewBox="0 0 40 44" fill="none">
              <Path
                d="M2 2L32 14V30"
                stroke={color.brand}
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path d="M28 30h8l-1 10h-6z" fill={color.brand} />
            </Svg>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}
