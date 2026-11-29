/**
 * 둘러보기 — 작은 휴대폰 속에서 커서가 앱을 눌러 본다 (캔버스 그대로).
 * 0~2 홈('공모전' 분야 탭) → 3~5 공모전 목록(홈 탭) → 6~8 홈(기웃허브 탭) → 9~11 기웃허브(홈 탭) → 반복.
 * 2·5·8·11에서 클릭. 분야를 눌러 들어갈 때만 화면이 밀려 들어오고, 하단 탭으로 갈 때는 바로 바뀐다.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import { color } from '@/theme';
import { EASE, useLoop, useReducedMotion, bake } from './motion';
import { Cursor } from '@/components/icons/OnboardingIcons';
import { ContestMini, HomeMini, HubMini } from './MiniScreens';

const PHASES = [1600, 1300, 420, 1900, 1100, 420, 1300, 1300, 420, 1900, 1100, 420];
const CUR_TOP = [200, 269, 269, 269, 497, 497, 497, 497, 497, 497, 497, 497];
const CUR_LEFT = [170, 30, 30, 30, 35, 35, 35, 128, 128, 128, 35, 35];
const CLICK = [2, 5, 8, 11];
type Page = 'home' | 'contests' | 'hub';
const pageOf = (p: number): Page => (p >= 3 && p <= 5 ? 'contests' : p >= 9 ? 'hub' : 'home');

const FLOAT = bake([0, 50, 100], [5, -9, 5], EASE.inOut);
const DISPLAY_SCALE = 0.9;

export const PHONE_W = 276;
export const PHONE_H = 556;
const BORDER = 8;
const INNER_W = PHONE_W - BORDER * 2; // 260

export default function DemoPhone({ running }: { running: boolean }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!running || reduce) return;
    timer.current = setTimeout(() => setPhase((phase + 1) % PHASES.length), PHASES[phase]);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [phase, running, reduce]);

  const page = pageOf(phase);
  const sc = phase === 1 || phase === 2;
  const back = phase === 4 || phase === 5;
  const hubT = phase === 8;
  const homeT = phase === 11;

  // 떠 있는 휴대폰 — 6s 위아래
  const float = useLoop(6000);

  return (
    <Animated.View
      style={{
        width: PHONE_W,
        height: PHONE_H,
        borderRadius: 42,
        backgroundColor: color.surface,
        zIndex: 1,
        shadowColor: color.ink,
        shadowOpacity: 0.26,
        shadowRadius: 29,
        shadowOffset: { width: 0, height: 32 },
        elevation: 16,
        transform: [{ translateY: float.interpolate(FLOAT) }, { scale: DISPLAY_SCALE }],
      }}
    >
      <View
        style={{
          width: PHONE_W,
          height: PHONE_H,
          borderRadius: 42,
          borderWidth: BORDER,
          borderColor: color.onboardingPhoneFrame,
          backgroundColor: color.surface,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            position: 'absolute',
            zIndex: 10,
            top: 7,
            left: (INNER_W - 64) / 2,
            width: 64,
            height: 6,
            borderRadius: 3,
            backgroundColor: color.onboardingPhoneFrame,
          }}
        />

        <Screen on={page === 'home'}>
          <HomeMini
            catLit={sc}
            catPress={phase === 2}
            nav={{
              pillTo: hubT ? 2 : 0,
              lit: hubT ? 'hub' : 'home',
              pressed: hubT ? 'hub' : null,
            }}
          />
        </Screen>
        <Screen on={page === 'contests'}>
          <ContestMini homePressed={back} />
        </Screen>
        <Screen on={page === 'hub'}>
          <HubMini
            nav={{
              pillTo: homeT ? 0 : 2,
              lit: homeT ? 'home' : 'hub',
              pressed: homeT ? 'home' : null,
            }}
          />
        </Screen>

        <PointerCursor
          top={CUR_TOP[phase]}
          left={CUR_LEFT[phase]}
          clicking={CLICK.includes(phase)}
        />
      </View>
    </Animated.View>
  );
}

function Screen({ on, children }: { on: boolean; children: React.ReactNode }) {
  if (!on) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: INNER_W,
        height: PHONE_H - BORDER * 2,
        overflow: 'hidden',
        backgroundColor: color.surface,
      }}
    >
      {children}
    </View>
  );
}

/** 커서 — 자리 이동 .88s, 클릭 때 90%(.13s) + 파란 동그라미 퍼짐(.18s) */
function PointerCursor({ top, left, clicking }: { top: number; left: number; clicking: boolean }) {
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
        width: 22,
        height: 27,
        shadowColor: color.ink,
        shadowOpacity: 0.28,
        shadowRadius: 2.5,
        shadowOffset: { width: 0, height: 4 },
        transform: [{ translateX: x }, { translateY: y }],
      }}
    >
      <Animated.View
        style={{
          transformOrigin: '2px 2px',
          transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.9] }) }],
        }}
      >
        <Cursor />
      </Animated.View>
      {clicking && (
        <Animated.View
          style={{
            position: 'absolute',
            top: -5,
            left: -5,
            width: 14,
            height: 14,
            borderRadius: 7,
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
