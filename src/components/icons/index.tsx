import { useEffect, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { color, radius, useMotion } from '@/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type IconProps = {
  size?: number;
  color?: string;
};

export function SearchIcon({ size = 18, color: iconColor = color.textMuted }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={11} cy={11} r={6.5} stroke={iconColor} strokeWidth={2} />
      <Path d="M16 16l4 4" stroke={iconColor} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function MoreIcon({ size = 22, color: iconColor = color.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={5} cy={12} r={1.8} fill={iconColor} />
      <Circle cx={12} cy={12} r={1.8} fill={iconColor} />
      <Circle cx={19} cy={12} r={1.8} fill={iconColor} />
    </Svg>
  );
}

export function BellIcon({
  size = 20,
  color: iconColor = color.ink,
  strokeWidth = 1.9,
}: IconProps & { strokeWidth?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={iconColor}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <Path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </Svg>
  );
}

export function BellOffIcon({ size = 14, color: iconColor = color.textFaint }: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={iconColor}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M6 8a6 6 0 0 1 9.3-5" />
      <Path d="M18 8c0 7 3 9 3 9H7" />
      <Path d="M6 8c0 7-3 9-3 9" />
      <Path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      <Path d="M3 3l18 18" />
    </Svg>
  );
}

export function CopyIcon({ size = 20, color: iconColor = color.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={8.5} y={8.5} width={11} height={11} rx={2.5} stroke={iconColor} strokeWidth={2} />
      <Path
        d="M15.5 8.5V6.5A2 2 0 0013.5 4.5h-7a2 2 0 00-2 2v7a2 2 0 002 2h2"
        stroke={iconColor}
        strokeWidth={2}
      />
    </Svg>
  );
}

export function TrashIcon({ size = 20, color: iconColor = color.danger }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 7h14M10 4h4M7 7l.8 11.2A2 2 0 009.8 20h4.4a2 2 0 002-1.8L17 7"
        stroke={iconColor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SendIcon({ size = 20, color: iconColor = color.surface }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 19V6M6 11l6-6 6 6"
        stroke={iconColor}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function LeaveIcon({ size = 20, color: iconColor = color.danger }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M14 4H6.5A1.5 1.5 0 005 5.5v13A1.5 1.5 0 006.5 20H14"
        stroke={iconColor}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Path
        d="M11 12h9M17 8.5L20.5 12 17 15.5"
        stroke={iconColor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function DeletedIcon({ size = 15, color: iconColor = color.textMuted }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Circle cx={8} cy={8} r={6.2} stroke={iconColor} strokeWidth={1.5} />
      <Path d="M3.8 12.2l8.4-8.4" stroke={iconColor} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

export function EnvelopeIcon({
  width = 20,
  height = 16,
  color: iconColor = color.ink,
  strokeWidth = 1.6,
}: {
  width?: number;
  height?: number;
  color?: string;
  strokeWidth?: number;
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 20 16" fill="none">
      <Rect
        x={1}
        y={1}
        width={18}
        height={14}
        rx={3}
        stroke={iconColor}
        strokeWidth={strokeWidth}
      />
      <Path
        d="M2 2.6 10 8.5l8-5.9"
        stroke={iconColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function PersonSilhouetteIcon({
  color: iconColor = color.brand,
  style,
}: IconProps & { style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[personSilhouetteStyles.container, style]}>
      <View style={[personSilhouetteStyles.head, { backgroundColor: iconColor }]} />
      <View style={[personSilhouetteStyles.body, { backgroundColor: iconColor }]} />
    </View>
  );
}

const personSilhouetteStyles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  head: {
    position: 'absolute',
    top: '20%',
    left: '31%',
    width: '38%',
    aspectRatio: 1,
    borderRadius: 999,
  },
  body: {
    position: 'absolute',
    bottom: '-36%',
    left: '14%',
    width: '72%',
    aspectRatio: 1,
    borderRadius: 999,
  },
});

export type AnimatedFilterIconProps = IconProps & {
  animationKey?: number;
};

export function AnimatedFilterIcon({
  size = 18,
  color: iconColor = color.ink,
  animationKey = 0,
}: AnimatedFilterIconProps) {
  const { reduced, easing, duration } = useMotion();
  const topHandleX = useSharedValue(16);
  const bottomHandleX = useSharedValue(8);

  useEffect(() => {
    if (animationKey === 0 || reduced) return;

    const moveTo = (to: number, moveDuration: number) =>
      withTiming(to, { duration: moveDuration, easing: easing.spring });

    topHandleX.value = withSequence(moveTo(8, duration.d1), moveTo(18, 140), moveTo(16, 120));
    bottomHandleX.value = withDelay(
      60,
      withSequence(moveTo(17, duration.d1), moveTo(6, 140), moveTo(8, 120)),
    );
  }, [animationKey, bottomHandleX, duration.d1, easing.spring, reduced, topHandleX]);

  const topHandleProps = useAnimatedProps(() => ({ cx: topHandleX.value }));
  const bottomHandleProps = useAnimatedProps(() => ({ cx: bottomHandleX.value }));

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 7h18M3 17h18"
        stroke={iconColor}
        strokeWidth={2}
        strokeLinecap="round"
        opacity={0.35}
      />
      <Path d="M3 7h11" stroke={iconColor} strokeWidth={2} strokeLinecap="round" />
      <AnimatedCircle
        animatedProps={topHandleProps}
        cy={7}
        r={2.4}
        fill={color.surface}
        stroke={iconColor}
        strokeWidth={2}
      />
      <Path d="M10 17h11" stroke={iconColor} strokeWidth={2} strokeLinecap="round" />
      <AnimatedCircle
        animatedProps={bottomHandleProps}
        cy={17}
        r={2.4}
        fill={color.surface}
        stroke={iconColor}
        strokeWidth={2}
      />
    </Svg>
  );
}

const BOOKMARK_DOTS = [0, 60, 120, 180, 240, 300].map((degrees, index) => {
  const radians = (degrees * Math.PI) / 180;
  const distance = index % 2 ? 15 : 19;
  return {
    dx: Math.sin(radians) * distance,
    dy: -Math.cos(radians) * distance,
  };
});

const ANIMATED_BOOKMARK_BASE_SIZE = 20;

export function AnimatedBookmarkIcon({
  saved,
  size = ANIMATED_BOOKMARK_BASE_SIZE,
  idleColor,
  strokeWidth,
}: {
  saved: boolean;
  size?: number;
  idleColor?: string;
  strokeWidth?: number;
}) {
  const ratio = size / ANIMATED_BOOKMARK_BASE_SIZE;
  const { reduced, easing, duration } = useMotion();
  const firstRender = useRef(true);
  const scale = useSharedValue(1);
  const burst = useSharedValue(1);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (reduced) return;

    if (saved) {
      scale.value = withSequence(
        withTiming(0.6, { duration: duration.d1 * 0.65, easing: easing.inOut }),
        withTiming(1.3, { duration: duration.d1 * 0.7, easing: easing.spring }),
        withTiming(1, { duration: duration.d1 * 0.65, easing: easing.spring }),
      );
      burst.value = withSequence(
        withTiming(0, { duration: 0 }),
        withDelay(60, withTiming(1, { duration: duration.d6, easing: easing.out })),
      );
      return;
    }

    scale.value = withSequence(
      withTiming(0.75, { duration: 100, easing: easing.inOut }),
      withTiming(1, { duration: 150, easing: easing.spring }),
    );
  }, [burst, duration, easing, reduced, saved, scale]);

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.6 * (1 - burst.value),
    transform: [{ scale: 0.2 + burst.value * 1.4 }],
    borderWidth: 6 * (1 - burst.value),
  }));

  return (
    <View style={[animatedBookmarkStyles.wrap, { width: size, height: size }]}>
      <Animated.View
        style={[
          animatedBookmarkStyles.ring,
          { width: RING_SIZE * ratio, height: RING_SIZE * ratio },
          ringStyle,
        ]}
        pointerEvents="none"
      />
      {BOOKMARK_DOTS.map((dot, index) => (
        <BookmarkBurstDot key={index} dx={dot.dx * ratio} dy={dot.dy * ratio} progress={burst} />
      ))}
      <Animated.View style={iconStyle}>
        <BookmarkIcon
          size={size}
          filled={saved}
          color={saved ? undefined : idleColor}
          strokeWidth={strokeWidth}
        />
      </Animated.View>
    </View>
  );
}

function BookmarkBurstDot({
  dx,
  dy,
  progress,
}: {
  dx: number;
  dy: number;
  progress: { value: number };
}) {
  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [
      { translateX: dx * progress.value },
      { translateY: dy * progress.value },
      { scale: 1 - progress.value },
    ],
  }));

  return <Animated.View style={[animatedBookmarkStyles.dot, style]} pointerEvents="none" />;
}

const RING_SIZE = 26;

const animatedBookmarkStyles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    borderRadius: radius.full,
    borderColor: color.brand,
    opacity: 0,
  },
  dot: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: radius.full,
    backgroundColor: color.brand,
    opacity: 0,
  },
});

export function TeamIcon({ size = 13, color: iconColor = color.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={iconColor}>
      <Circle cx={9} cy={7.5} r={4} />
      <Path d="M1.5 20.5a7.5 7.5 0 0 1 15 0V21h-15z" />
      <Circle cx={17} cy={8.5} r={3.2} />
      <Path d="M17.5 13.2a6.3 6.3 0 0 1 5 6.3V21h-4.4v-.5a9 9 0 0 0-2.6-6.4 6 6 0 0 1 2-.9z" />
    </Svg>
  );
}

export function EyeIcon({
  size = 14,
  color: iconColor = color.textFaint,
  strokeWidth = 1.8,
}: IconProps & { strokeWidth?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={iconColor}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <Circle cx={12} cy={12} r={3} />
    </Svg>
  );
}

export function BookmarkIcon({
  size = 20,
  filled = false,
  color: iconColor,
  strokeWidth = 1.8,
}: {
  size?: number;
  filled?: boolean;
  color?: string;
  strokeWidth?: number;
}) {
  const resolvedColor = iconColor ?? (filled ? color.brand : color.textMuted);

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? resolvedColor : 'none'}
      stroke={resolvedColor}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    >
      <Path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </Svg>
  );
}

// 학생 인증 전이라 잠긴 기능에 붙이는 자물쇠. outline은 다른 아이콘 위에 겹칠 때 두르는 테두리 색이에요
export function LockIcon({
  size = 16,
  color: iconColor = color.ink,
  outline,
}: IconProps & { outline?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {outline && (
        <>
          <Path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" stroke={outline} strokeWidth={7} />
          <Rect x={2.5} y={8.5} width={19} height={15} rx={4.5} fill={outline} />
        </>
      )}
      <Rect x={4.5} y={10.5} width={15} height={11} rx={2.5} fill={iconColor} />
      <Path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" stroke={iconColor} strokeWidth={2.4} />
    </Svg>
  );
}

// 인증 안내 카드의 선 자물쇠
export function LockOutlineIcon({ size = 24, color: iconColor = color.textMuted }: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={iconColor}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Rect x={5} y={11} width={14} height={10} rx={2} />
      <Path d="M8 11V7a4 4 0 0 1 8 0v4" />
      <Path d="M12 15v2" />
    </Svg>
  );
}

// 잠긴 스크랩 버튼. 북마크 가운데에 작은 자물쇠가 있어요
export function LockedBookmarkIcon({ size = 20, color: iconColor = color.textMuted }: IconProps) {
  return (
    <View style={lockedBookmarkStyles.wrap}>
      <BookmarkIcon size={size} color={iconColor} />
      <View style={lockedBookmarkStyles.lock}>
        <LockIcon size={size * 0.45} color={iconColor} />
      </View>
    </View>
  );
}

const lockedBookmarkStyles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  lock: { position: 'absolute', top: '20%' },
});

export function ChevronIcon({
  size = 12,
  color: iconColor = color.ink,
  dir = 'down',
}: IconProps & { dir?: 'down' | 'left' | 'right' }) {
  const path = dir === 'down' ? 'm6 9 6 6 6-6' : dir === 'left' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6';

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={iconColor}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d={path} />
    </Svg>
  );
}

export function CheckIcon({ size = 12, color: iconColor = color.surface }: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={iconColor}
      strokeWidth={3.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="m5 12 5 5 9-10" />
    </Svg>
  );
}

export function PlusIcon({
  size = 20,
  color: iconColor = color.surface,
  strokeWidth = 2.4,
}: IconProps & { strokeWidth?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={iconColor}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    >
      <Path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

export function MinusIcon({ size = 20, color: iconColor = color.surface }: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={iconColor}
      strokeWidth={2.4}
      strokeLinecap="round"
    >
      <Path d="M5 12h14" />
    </Svg>
  );
}

export function AlertCircleIcon({ size = 16, color: iconColor = color.danger }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Circle cx={8} cy={8} r={7} fill={iconColor} />
      <Rect x={7.1} y={3.8} width={1.8} height={5.4} rx={0.9} fill={color.surface} />
      <Circle cx={8} cy={11.6} r={1} fill={color.surface} />
    </Svg>
  );
}

export const LOGO_HEAD_L = { cx: 58, cy: 28, r: 16 };
export const LOGO_HEAD_R = { cx: 134, cy: 28, r: 16 };
export const LOGO_ARM_L = 'M24 120V99C24 79 37 65 57 65C69 65 79 71 88 81';
export const LOGO_ARM_R = 'M168 120V99C168 79 155 65 135 65C123 65 113 71 104 81';
export const LOGO_SHAKE = 'M88 81L96 90L104 81';
const LOGO_FULL =
  'M24 120V99C24 79 37 65 57 65C69 65 79 71 88 81L96 90L104 81C113 71 123 65 135 65C155 65 168 79 168 99V120';

export const LogoMark = ({
  width = 28,
  height = 22,
  color: markColor = color.brand,
}: {
  width?: number;
  height?: number;
  color?: string;
}) => {
  return (
    <Svg width={width} height={height} viewBox="8 0 176 138" fill="none">
      <Circle {...LOGO_HEAD_L} fill={markColor} />
      <Circle {...LOGO_HEAD_R} fill={markColor} />
      <Path
        d={LOGO_FULL}
        stroke={markColor}
        strokeWidth={20}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

export const Cursor = ({ scale = 1 }: { scale?: number }) => {
  return (
    <Svg width={22 * scale} height={27 * scale} viewBox="0 0 25 30" fill="none">
      <Path
        d="M2.5 2.2V22.1L7.7 17.7L12 26.9L16 25L11.7 16L18.8 15.1L2.5 2.2Z"
        fill={color.onboardingPhoneFrame}
        stroke={color.surface}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
    </Svg>
  );
};
export const CloseX = () => {
  return (
    <Svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color.textBody}
      strokeWidth={2.4}
      strokeLinecap="round"
    >
      <Path d="M6 6l12 12M18 6L6 18" />
    </Svg>
  );
};

// 카카오 공식 로그인 버튼 안의 말풍선 모양 (버튼 좌표 그대로예요)
const KAKAO_SYMBOL_PATH =
  'M124.001 16.5225C120.422 16.5225 117.522 19.0037 117.522 22.0641C117.522 24.0312 118.722 25.7596 120.529 26.7423L119.918 29.2113C119.895 29.285 119.913 29.364 119.962 29.4184C119.998 29.457 120.046 29.478 120.093 29.478C120.134 29.478 120.174 29.464 120.208 29.4341L122.834 27.5144C123.212 27.5723 123.601 27.6039 123.999 27.6039C127.577 27.6039 130.478 25.1226 130.478 22.0623C130.478 19.002 127.578 16.5225 124.001 16.5225Z';

export const KakaoSymbol = ({ size = 24 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="117 16 14 14" fill="none">
    <Path d={KAKAO_SYMBOL_PATH} fill={color.authKakaoForeground} />
  </Svg>
);

export const KakaoLoginArt = () => {
  return (
    <Svg width={336} height={46} viewBox="0 0 336 46" fill="none">
      <Rect width={336} height={46} rx={12} fill={color.authKakao} />
      <Path d={KAKAO_SYMBOL_PATH} fill={color.authKakaoForeground} />
      <Path
        d="M145.087 17.9531C145.072 21.8203 143.886 25.2627 139.096 27.6211L138.334 26.5811C140.707 25.4165 142.121 24.0029 142.904 22.333L138.612 22.7432L138.407 21.542L143.329 21.2051C143.527 20.5386 143.644 19.8281 143.695 19.0811H139.096V17.9531H145.087ZM148.485 16.6201V21.8643H150.521V23.0068H148.485V29.7305H147.094V16.6201H148.485ZM158.051 17.9531C158.036 21.8203 156.85 25.2627 152.06 27.6211L151.298 26.5811C153.671 25.4165 155.084 24.0029 155.868 22.333L151.576 22.7432L151.371 21.542L156.293 21.2051C156.491 20.5386 156.608 19.8281 156.659 19.0811H152.06V17.9531H158.051ZM161.449 16.6201V21.8643H163.485V23.0068H161.449V29.7305H160.058V16.6201H161.449ZM170.165 17.4111C172.978 17.4258 175.014 18.8027 175.014 20.8975C175.014 22.8677 173.307 24.1641 170.854 24.3691V26.9473H176.2V28.1045H164.188V26.9473H169.477V24.3691C167.038 24.1641 165.331 22.8677 165.331 20.8975C165.331 18.8027 167.367 17.4258 170.165 17.4111ZM170.165 18.5537C168.144 18.5391 166.679 19.4766 166.679 20.8975C166.679 22.377 168.144 23.2852 170.165 23.2998C172.201 23.2852 173.666 22.377 173.666 20.8975C173.666 19.4766 172.201 18.5391 170.165 18.5537ZM192.826 27.0059V28.1777H180.814V27.0059H186.103V24.7061H182.279V20.5312H189.984V18.6855H182.25V17.543H191.361V21.6445H183.656V23.5635H191.669V24.7061H187.479V27.0059H192.826ZM204.179 17.9531V19.3594C204.179 21.0586 204.179 22.9043 203.695 25.7021L202.274 25.5703C202.802 22.9482 202.802 21.0146 202.802 19.3594V19.0957H195.067V17.9531H204.179ZM205.746 26.7275V27.8848H193.778V26.7275H205.746ZM217.626 16.6348V26.1709H216.234V16.6348H217.626ZM218.021 28.3389V29.4668H209.042V25.2041H210.448V28.3389H218.021ZM210.507 17.5137C212.484 17.5137 213.993 18.8613 213.993 20.7656C213.993 22.6992 212.484 24.0322 210.507 24.0322C208.529 24.0322 207.006 22.6992 207.006 20.7656C207.006 18.8613 208.529 17.5137 210.507 17.5137ZM210.507 18.7295C209.276 18.7295 208.368 19.5645 208.368 20.7656C208.368 21.9961 209.276 22.8164 210.507 22.8164C211.708 22.8164 212.631 21.9961 212.631 20.7656C212.631 19.5645 211.708 18.7295 210.507 18.7295Z"
        fill={color.authKakaoForeground}
        fillOpacity={0.85}
      />
    </Svg>
  );
};
