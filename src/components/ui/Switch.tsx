import { Animated } from 'react-native';

import { useTween } from '@/hooks/useTween';
import { color, duration, easing, layout, radius, shadowCompat } from '@/theme';

// 켤 때 손잡이가 움직이는 거리
const KNOB_TRAVEL = layout.switchWidth - layout.switchKnobSize - layout.switchInset * 2;

export type SwitchProps = {
  on: boolean;
  accent?: string; // 켜졌을 때 색
};

/** 켜고 끄는 스위치 모양. 누르기와 화면 읽기(role, 상태)는 이걸 감싼 줄이 맡아요. */
export function Switch({ on, accent = color.brand }: SwitchProps) {
  const knob = useTween(on ? 1 : 0, duration.d2, easing.spring);
  const track = useTween(on ? 1 : 0, duration.d1, easing.inOut, false);

  return (
    <Animated.View
      style={{
        width: layout.switchWidth,
        height: layout.switchHeight,
        borderRadius: radius.full,
        backgroundColor: track.interpolate({
          inputRange: [0, 1],
          outputRange: [color.line, accent],
        }),
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          top: layout.switchInset,
          left: layout.switchInset,
          width: layout.switchKnobSize,
          height: layout.switchKnobSize,
          borderRadius: radius.full,
          backgroundColor: color.surface,
          ...shadowCompat.control,
          transform: [
            { translateX: knob.interpolate({ inputRange: [0, 1], outputRange: [0, KNOB_TRAVEL] }) },
          ],
        }}
      />
    </Animated.View>
  );
}
