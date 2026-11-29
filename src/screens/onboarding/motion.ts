import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

export const EASE = {
  out: Easing.bezier(0.22, 1, 0.36, 1),
  pop: Easing.bezier(0.34, 1.56, 0.64, 1),
  std: Easing.bezier(0.4, 0, 0.2, 1),
  ease: Easing.bezier(0.25, 0.1, 0.25, 1),
  inOut: Easing.bezier(0.42, 0, 0.58, 1),
};

export function useReducedMotion() {
  const [r, setR] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => live && setR(v))
      .catch(() => live && setR(false));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setR);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return r;
}

export function useScreenReaderEnabled() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((value) => live && setEnabled(value))
      .catch(() => live && setEnabled(false));
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setEnabled);
    return () => {
      live = false;
      subscription.remove();
    };
  }, []);
  return enabled;
}

export function useEnter(ms: number, easing = EASE.out, delay = 0, on = true) {
  const [v] = useState(() => new Animated.Value(on ? 0 : 1));
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!on || reduce === null) return;
    if (reduce) {
      v.setValue(1);
      return;
    }
    v.setValue(0);
    const a = Animated.timing(v, {
      toValue: 1,
      duration: ms,
      delay,
      easing,
      useNativeDriver: true,
    });
    a.start();
    return () => a.stop();
  }, [delay, easing, ms, on, reduce, v]);
  return v;
}

export function useLoop(ms: number, delay = 0, easing = Easing.linear) {
  const [v] = useState(() => new Animated.Value(0));
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce !== false) return;
    const loop = Animated.loop(
      Animated.timing(v, { toValue: 1, duration: ms, easing, useNativeDriver: true }),
    );
    const t = setTimeout(() => loop.start(), delay);
    return () => {
      clearTimeout(t);
      loop.stop();
    };
  }, [delay, easing, ms, reduce, v]);
  return v;
}

export function useTween(target: number, ms: number, easing = EASE.out, native = true) {
  const [v] = useState(() => new Animated.Value(target));
  useEffect(() => {
    Animated.timing(v, { toValue: target, duration: ms, easing, useNativeDriver: native }).start();
  }, [easing, ms, native, target, v]);
  return v;
}

export function bake(pct: number[], vals: number[], easing: (t: number) => number, steps = 12) {
  const inputRange: number[] = [0];
  const outputRange: number[] = [vals[0]];
  for (let i = 0; i < pct.length - 1; i++) {
    for (let j = 1; j <= steps; j++) {
      const u = j / steps;
      inputRange.push((pct[i] + u * (pct[i + 1] - pct[i])) / 100);
      outputRange.push(vals[i] + (vals[i + 1] - vals[i]) * easing(u));
    }
  }
  return { inputRange, outputRange };
}
