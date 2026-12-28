import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { color, radius, shadow, useMotion } from '@/theme';

// 팀에 합류했을 때: 팀원들이 나를 둥글게 둘러싸고 천천히 돌아요
export const CREW_SIZE = 340;

const CENTER = CREW_SIZE / 2;
const RING = 208;
const MATE = 64;
const ME = 96;
const SPIN_DURATION = 16000;
const POP_EASING = Easing.bezier(0.34, 1.56, 0.64, 1);
const POP = {
  me: { delay: 200, duration: 550 },
  ring: { delay: 200, duration: 500 },
  mate: { delay: 450, step: 100, duration: 450 },
} as const;

// 원본 시안의 팀원 위치 (가운데 기준으로 위, 오른쪽 위, 오른쪽 아래, 아래, 왼쪽 아래, 왼쪽 위)
const MATES = [
  { x: 0, y: -104 },
  { x: 90, y: -52 },
  { x: 90, y: 52 },
  { x: 0, y: 104 },
  { x: -90, y: 52 },
  { x: -90, y: -52 },
] as const;

export function InviteCrew() {
  const { reduced } = useMotion();
  const [spin] = useState(() => new Animated.Value(0));
  const [pops] = useState(() => ({
    me: new Animated.Value(reduced ? 1 : 0),
    ring: new Animated.Value(reduced ? 1 : 0),
    mates: MATES.map(() => new Animated.Value(reduced ? 1 : 0)),
  }));

  useEffect(() => {
    if (reduced) {
      pops.me.setValue(1);
      pops.ring.setValue(1);
      pops.mates.forEach((value) => value.setValue(1));
      return;
    }
    const pop = (value: Animated.Value, delay: number, duration: number, easing = POP_EASING) =>
      Animated.timing(value, { toValue: 1, delay, duration, easing, useNativeDriver: true });

    const entrance = Animated.parallel([
      pop(pops.me, POP.me.delay, POP.me.duration),
      pop(pops.ring, POP.ring.delay, POP.ring.duration, Easing.out(Easing.ease)),
      ...pops.mates.map((value, index) =>
        pop(value, POP.mate.delay + index * POP.mate.step, POP.mate.duration),
      ),
    ]);
    const rotation = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: SPIN_DURATION,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    entrance.start();
    rotation.start();
    return () => {
      entrance.stop();
      rotation.stop();
    };
  }, [pops, reduced, spin]);

  const turn = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const turnBack = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-360deg'] });
  const popStyle = (value: Animated.Value) => ({
    opacity: value.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
    transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
  });

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="팀원들이 나를 둥글게 둘러싸는 모습"
      style={styles.box}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: turn }] }]}>
        <Animated.View style={[styles.ring, popStyle(pops.ring)]} />
        {MATES.map((mate, index) => (
          <Animated.View
            key={`${mate.x},${mate.y}`}
            style={[
              styles.mateSlot,
              { left: CENTER + mate.x - MATE / 2, top: CENTER + mate.y - MATE / 2 },
              { transform: [{ rotate: turnBack }] },
            ]}
          >
            <Animated.View style={popStyle(pops.mates[index])}>
              <Person size={MATE} background={color.inviteCrewTint} figure={color.inviteCrew} />
            </Animated.View>
          </Animated.View>
        ))}
      </Animated.View>
      <Animated.View style={[styles.me, popStyle(pops.me)]}>
        <Person size={ME} background={color.brand} figure={color.surface} />
      </Animated.View>
    </View>
  );
}

// 동그라미 안 사람 실루엣. 원본 64px 기준 머리 20px, 몸 38×23px 비율을 크기에 맞춰 키워요
function Person({
  size,
  background,
  figure,
}: {
  size: number;
  background: string;
  figure: string;
}) {
  const k = size / MATE;
  const head = 20 * k;
  const bodyWidth = 38 * k;
  const bodyHeight = 23 * k;

  return (
    <View style={[styles.person, { width: size, height: size, backgroundColor: background }]}>
      <View
        style={{
          position: 'absolute',
          left: (size - head) / 2,
          top: 13 * k,
          width: head,
          height: head,
          borderRadius: radius.full,
          backgroundColor: figure,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: (size - bodyWidth) / 2,
          bottom: 0,
          width: bodyWidth,
          height: bodyHeight,
          borderTopLeftRadius: bodyWidth / 2,
          borderTopRightRadius: bodyWidth / 2,
          backgroundColor: figure,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: CREW_SIZE, height: CREW_SIZE },
  ring: {
    position: 'absolute',
    left: CENTER - RING / 2,
    top: CENTER - RING / 2,
    width: RING,
    height: RING,
    borderRadius: radius.full,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: color.inviteEnvelopeLine,
  },
  mateSlot: { position: 'absolute', width: MATE, height: MATE },
  me: {
    position: 'absolute',
    left: CENTER - ME / 2,
    top: CENTER - ME / 2,
    borderRadius: radius.full,
    ...shadow.brand,
  },
  person: { borderRadius: radius.full, overflow: 'hidden' },
});
