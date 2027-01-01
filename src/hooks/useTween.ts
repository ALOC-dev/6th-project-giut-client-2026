import { useEffect, useState } from 'react';
import { Animated } from 'react-native';

import { easing, useMotion } from '@/theme';

/** target이 바뀌면 그 값까지 부드럽게 움직여요. 움직임 줄이기를 켰으면 바로 바꿔요. */
export function useTween(target: number, ms: number, timingEasing = easing.out, native = true) {
  const [v] = useState(() => new Animated.Value(target));
  const reduce = useMotion().reduced;
  useEffect(() => {
    if (reduce) {
      v.stopAnimation();
      v.setValue(target);
      return;
    }

    const animation = Animated.timing(v, {
      toValue: target,
      duration: ms,
      easing: timingEasing,
      useNativeDriver: native,
    });
    animation.start();
    return () => animation.stop();
  }, [ms, native, reduce, target, timingEasing, v]);
  return v;
}
