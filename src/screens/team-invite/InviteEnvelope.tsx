import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { color, useMotion } from '@/theme';

// 지원서를 보낸 화면(WaxEnvelopeHero)의 봉투(150×108)를 4/3배로 키운 크기예요
export const ENVELOPE_WIDTH = 200;
export const ENVELOPE_HEIGHT = 144;
// 지원서 봉투 기준 값(떠오르는 높이, 그림자)을 이 크기에 맞춰 키워요
const HERO_K = ENVELOPE_WIDTH / 150;
// 원본 시안(290px 봉투) 기준 움직임을 이 크기에 맞춰 줄여요
const K = ENVELOPE_WIDTH / 290;

const ARRIVE = { duration: 900, easing: Easing.bezier(0.22, 1, 0.36, 1) } as const;
const TEAR = { delay: 1150, duration: 700, easing: Easing.bezier(0.3, 1.35, 0.5, 1) } as const;
// 찢어진 두 조각이 벌어지는 거리
const TEAR_SHIFT_X = 20 * K;
const TEAR_SHIFT_Y = 18 * K;
const TEAR_ROTATE = 7;

// 둥실둥실: 지원서를 보낸 화면의 봉투(WaxEnvelopeHero)와 같은 움직임이에요
// 3.4초마다 16px 떠올랐다 내려오고, -4도와 3도 사이로 살짝 기울어요. 바닥 그림자도 같이 줄었다 커져요
const FLOAT = { duration: 3400, rise: 16 * HERO_K, tilt: [-4, 3, -4] } as const;
const FLOAT_EASE = Easing.bezier(0.42, 0, 0.58, 1);
const SHADOW = { width: 130 * HERO_K, height: 40 * HERO_K, gap: 25 * HERO_K } as const;

// 0% → 50% → 100% 사이를 부드럽게 오가는 값을 interpolate에 넣을 모양으로 만들어요
function wave(values: readonly [number, number, number], steps = 12) {
  const inputRange = [0];
  const outputRange: number[] = [values[0]];
  for (const [from, to, start] of [
    [values[0], values[1], 0],
    [values[1], values[2], 0.5],
  ] as const) {
    for (let step = 1; step <= steps; step += 1) {
      const progress = step / steps;
      inputRange.push(start + progress / 2);
      outputRange.push(from + (to - from) * FLOAT_EASE(progress));
    }
  }
  return { inputRange, outputRange };
}

const FLOAT_Y = wave([0, -FLOAT.rise, 0]);
const FLOAT_TILT = wave(FLOAT.tilt);
const SHADOW_SCALE = wave([1, 0.72, 1]);
const SHADOW_OPACITY = wave([0.22, 0.1, 0.22]);

// 찢긴 자리 (봉투 viewBox 64×46 기준). 가운데를 지그재그로 가로질러요
const TEAR_EDGE = '32,0 28.2,6 35.2,12.4 28.8,18.9 35.8,25.3 28.2,32.2 34.6,39.1 32,46';
const LEFT_HALF = `-26,-19 32,-19 ${TEAR_EDGE} 32,65 -26,65`;
const RIGHT_HALF = `90,-19 32,-19 ${TEAR_EDGE} 32,65 90,65`;

type Palette = {
  back: string;
  front: string;
  flap: string;
  line: string;
  fold: string;
  seal: string;
  sealFace: string;
  sealLine: string;
};

const PALETTE: Palette = {
  back: color.inviteEnvelope,
  front: color.surface,
  flap: color.inviteEnvelopeFlap,
  line: color.inviteEnvelopeLine,
  fold: color.inviteEnvelopeFold,
  seal: color.inviteSeal,
  sealFace: color.inviteSealFace,
  sealLine: color.inviteSealLine,
};

// 만료되거나 합류할 수 없을 때는 회색으로 흐리게 보여줘요
const MUTED_PALETTE: Palette = {
  back: color.surfaceMuted,
  front: color.surface,
  flap: color.surfaceSubtle,
  line: color.line,
  fold: color.lineSoft,
  seal: color.textFaint,
  sealFace: color.textDisabled,
  sealLine: color.textMuted,
};

type InviteEnvelopeProps = {
  // 만료된 초대장: 반으로 찢어져요
  torn?: boolean;
  // 쓸 수 없는 초대장: 회색으로 흐려져요
  muted?: boolean;
};

export function InviteEnvelope({ torn = false, muted = false }: InviteEnvelopeProps) {
  const { reduced } = useMotion();
  const [arrive] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const [split] = useState(() => new Animated.Value(reduced && torn ? 1 : 0));
  const [tear] = useState(() => new Animated.Value(reduced && torn ? 1 : 0));
  const [float] = useState(() => new Animated.Value(0));
  const palette = muted ? MUTED_PALETTE : PALETTE;
  // 찢어진 초대장은 바닥에 떨어진 느낌이라 띄우지 않아요
  const floating = !torn;

  useEffect(() => {
    if (reduced) {
      arrive.setValue(1);
      split.setValue(torn ? 1 : 0);
      tear.setValue(torn ? 1 : 0);
      return;
    }
    const steps = [
      Animated.timing(arrive, { toValue: 1, ...ARRIVE, useNativeDriver: true }),
      ...(torn
        ? [
            Animated.delay(TEAR.delay - ARRIVE.duration),
            Animated.timing(split, { toValue: 1, duration: 0, useNativeDriver: true }),
            Animated.timing(tear, {
              toValue: 1,
              duration: TEAR.duration,
              easing: TEAR.easing,
              useNativeDriver: true,
            }),
          ]
        : []),
    ];
    const animation = Animated.sequence(steps);
    animation.start();
    return () => animation.stop();
  }, [arrive, reduced, split, tear, torn]);

  useEffect(() => {
    if (reduced || !floating) {
      float.setValue(0);
      return;
    }
    // 날아와서 자리를 잡은 뒤부터 떠요
    const animation = Animated.sequence([
      Animated.delay(ARRIVE.duration),
      Animated.loop(
        Animated.timing(float, {
          toValue: 1,
          duration: FLOAT.duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ),
    ]);
    animation.start();
    return () => animation.stop();
  }, [float, floating, reduced]);

  const floatStyle = {
    transform: [
      { translateY: float.interpolate(FLOAT_Y) },
      {
        rotate: float.interpolate({
          inputRange: FLOAT_TILT.inputRange,
          outputRange: FLOAT_TILT.outputRange.map((value) => `${value}deg`),
        }),
      },
    ],
  };

  const arriveStyle = {
    opacity: arrive.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 1, 1] }),
    transform: [
      { translateX: arrive.interpolate({ inputRange: [0, 1], outputRange: [198 * K, 0] }) },
      { translateY: arrive.interpolate({ inputRange: [0, 1], outputRange: [-374 * K, 0] }) },
      { rotate: arrive.interpolate({ inputRange: [0, 1], outputRange: ['22deg', '0deg'] }) },
      { scale: arrive.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) },
    ],
  };

  const halfStyle = (side: -1 | 1) => ({
    opacity: split,
    transformOrigin: '50% 100%',
    transform: [
      {
        translateX: tear.interpolate({ inputRange: [0, 1], outputRange: [0, side * TEAR_SHIFT_X] }),
      },
      { translateY: tear.interpolate({ inputRange: [0, 1], outputRange: [0, TEAR_SHIFT_Y] }) },
      {
        rotate: tear.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', `${side * TEAR_ROTATE}deg`],
        }),
      },
    ],
  });

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={torn ? '찢어진 초대장 봉투' : '밀랍 도장으로 봉한 초대장 봉투'}
      style={[styles.box, muted && styles.muted]}
    >
      {floating ? (
        <Animated.View
          style={[
            styles.shadow,
            {
              opacity: Animated.multiply(arrive, float.interpolate(SHADOW_OPACITY)),
              transform: [{ scale: float.interpolate(SHADOW_SCALE) }],
            },
          ]}
        >
          <Svg width={SHADOW.width} height={SHADOW.height}>
            <Defs>
              <RadialGradient id="inviteEnvelopeShadow" cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="0" stopColor={shadowColor(muted)} stopOpacity={1} />
                <Stop offset="0.45" stopColor={shadowColor(muted)} stopOpacity={0.8} />
                <Stop offset="1" stopColor={shadowColor(muted)} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse
              cx={SHADOW.width / 2}
              cy={SHADOW.height / 2}
              rx={SHADOW.width / 2}
              ry={SHADOW.height / 2}
              fill="url(#inviteEnvelopeShadow)"
            />
          </Svg>
        </Animated.View>
      ) : null}
      <Animated.View style={[StyleSheet.absoluteFill, arriveStyle]}>
        <Animated.View style={[StyleSheet.absoluteFill, floatStyle]}>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              torn && { opacity: split.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) },
            ]}
          >
            <EnvelopeArt palette={palette} />
          </Animated.View>
          {torn ? (
            <>
              <Animated.View style={[StyleSheet.absoluteFill, halfStyle(-1)]}>
                <EnvelopeArt palette={palette} clip={LEFT_HALF} />
              </Animated.View>
              <Animated.View style={[StyleSheet.absoluteFill, halfStyle(1)]}>
                <EnvelopeArt palette={palette} clip={RIGHT_HALF} />
              </Animated.View>
            </>
          ) : null}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

function shadowColor(muted: boolean) {
  return muted ? color.textDisabled : color.inviteEnvelopeShadow;
}

function EnvelopeArt({ palette, clip }: { palette: Palette; clip?: string }) {
  const clipId = clip ? `invite-tear-${clip === LEFT_HALF ? 'left' : 'right'}` : undefined;

  return (
    <Svg
      width={ENVELOPE_WIDTH}
      height={ENVELOPE_HEIGHT}
      viewBox="0 0 64 46"
      preserveAspectRatio="none"
      style={styles.svg}
    >
      {clip ? (
        <Defs>
          <ClipPath id={clipId}>
            <Polygon points={clip} />
          </ClipPath>
        </Defs>
      ) : null}
      <G clipPath={clipId ? `url(#${clipId})` : undefined}>
        {/* 봉투 안쪽 */}
        <Rect x={0} y={0} width={64} height={46} rx={4.85} ry={5} fill={palette.back} />
        {/* 앞주머니와 접힌 선 */}
        <Path
          d="M1 14 L26 26 L38 26 L63 14 L63 40 Q63 45 58 45 L6 45 Q1 45 1 40 Z"
          fill={palette.front}
        />
        <Path
          d="M1.5 14.3 L26 26 L38 26 L62.5 14.3"
          fill="none"
          stroke={palette.line}
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
        <Rect
          x={1}
          y={1}
          width={62}
          height={44}
          rx={5}
          fill="none"
          stroke={palette.line}
          strokeWidth={0.9}
        />
        <Path
          d="M2 44 L26 24 M62 44 L38 24"
          stroke={palette.fold}
          strokeWidth={1}
          strokeLinecap="round"
        />
        {/* 뚜껑 */}
        <Path
          d="M1 6 Q1 1 6 1 L58 1 Q63 1 63 6 L63 15 L32 30 L1 15 Z"
          fill={palette.flap}
          stroke={palette.line}
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
        {/* 밀랍 도장: 원본 44px를 봉투 가운데(가로 50%, 세로 54.3%)에 놓아요 */}
        <G transform="translate(21.33 13.98) scale(0.5333 0.55)">
          <Path
            d="M20 2 C27 2 30 6 34 8 C38 12 38 16 37 20 C38 25 36 30 32 33 C29 37 24 38 20 38 C15 38 11 37 8 33 C4 30 2 25 3 20 C2 15 4 10 8 7 C11 4 15 2 20 2 Z"
            fill={palette.seal}
          />
          <Circle
            cx={20}
            cy={20}
            r={13}
            fill={palette.sealFace}
            stroke={palette.sealLine}
            strokeWidth={1.6}
          />
          <Circle cx={15.5} cy={15} r={2.3} fill={palette.sealLine} />
          <Circle cx={24.5} cy={15} r={2.3} fill={palette.sealLine} />
          <Path
            d="M12 27 C12 21 15 19 17.5 21.5 L20 24 L22.5 21.5 C25 19 28 21 28 27"
            fill="none"
            stroke={palette.sealLine}
            strokeWidth={2.6}
            strokeLinecap="round"
          />
        </G>
      </G>
    </Svg>
  );
}

const styles = StyleSheet.create({
  box: { width: ENVELOPE_WIDTH, height: ENVELOPE_HEIGHT },
  muted: { opacity: 0.6 },
  // 봉투 아래 SHADOW.gap만큼 떨어진 바닥에 깔려요
  shadow: {
    position: 'absolute',
    left: (ENVELOPE_WIDTH - SHADOW.width) / 2,
    top: ENVELOPE_HEIGHT + SHADOW.gap - SHADOW.height / 2,
    width: SHADOW.width,
    height: SHADOW.height,
  },
  svg: { overflow: 'visible' },
});
