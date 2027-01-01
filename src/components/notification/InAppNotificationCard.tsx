import { XIcon, type Icon as PhosphorIcon } from 'phosphor-react-native';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, PanResponder, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { color, layout, radius, shadowCompat, space, useMotion } from '@/theme';

// 카드가 떠 있는 시간
export const IN_APP_NOTIFICATION_MS = 4_000;
// 스크린리더를 쓸 때는 카드를 찾아 누를 시간이 더 필요해서 길게 띄워요
export const IN_APP_NOTIFICATION_SCREEN_READER_MS = 12_000;
// 이만큼 위로 밀거나, 이보다 빠르게 위로 튕기면 닫아요
const SWIPE_CLOSE_DISTANCE = 24;
const SWIPE_CLOSE_VELOCITY = -0.3;
// 위로 미는 움직임으로 보는 거리. 작을수록 손가락을 빨리 따라와요
const SWIPE_START_DISTANCE = 4;
// 아래로 끌면 조금만 따라와요 (카드가 화면 안으로 내려오지 않게)
const PULL_DOWN_RESISTANCE = 0.15;

// 위로 미는 움직임인지 (세로로 더 많이 움직였고 위쪽이에요)
const isSwipeUp = (gesture: { dx: number; dy: number }) =>
  gesture.dy < -SWIPE_START_DISTANCE && Math.abs(gesture.dy) > Math.abs(gesture.dx);
// 카드가 숨는 곳. 상태 표시줄 위로 완전히 빠지게 카드 높이보다 넉넉히 올려요
const HIDDEN_OFFSET = 180;

export type InAppNotificationCardProps = {
  label: string; // 종류 이름 (팀 초대, 내 팀 지원자 등)
  Icon: PhosphorIcon;
  tone: { tint: string; text: string; label?: string };
  title: string;
  body: string;
  topInset: number;
  onPress: () => void;
  onDismiss: () => void; // 닫히는 움직임이 끝난 뒤 불러요
};

/**
 * 앱을 보는 중에 온 알림. 위에서 내려오고 4초 뒤 올라가요.
 * 닫기 버튼이나 위로 밀어서 먼저 닫을 수 있어요. 누르면 onPress예요.
 */
export function InAppNotificationCard({
  label,
  Icon,
  tone,
  title,
  body,
  topInset,
  onPress,
  onDismiss,
}: InAppNotificationCardProps) {
  const { duration, easing, reduced } = useMotion();
  const hiddenY = -(topInset + HIDDEN_OFFSET);
  const y = useSharedValue(reduced ? 0 : hiddenY);
  const closingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const screenReaderRef = useRef(false);

  const clearTimer = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  // swiped: 손가락으로 밀어 닫을 때예요. 손가락 속도를 이어받게 빠르게 출발해서 바로 날아가요
  const close = ({ swiped = false } = {}) => {
    if (closingRef.current) return;
    closingRef.current = true;
    clearTimer();
    if (reduced) {
      onDismiss();
      return;
    }
    const time = swiped ? duration.d1 : duration.d2;
    y.set(withTiming(hiddenY, { duration: time, easing: swiped ? easing.out : easing.exit }));
    dismissTimerRef.current = setTimeout(onDismiss, time);
  };

  const startTimer = () => {
    clearTimer();
    const time = screenReaderRef.current
      ? IN_APP_NOTIFICATION_SCREEN_READER_MS
      : IN_APP_NOTIFICATION_MS;
    timerRef.current = setTimeout(() => close(), time);
  };

  // 덜 밀고 놓았을 때 제자리로 돌아가고 다시 4초를 세요
  const reset = () => {
    y.set(withTiming(0, { duration: duration.d2, easing: easing.out }));
    startTimer();
  };

  // PanResponder는 한 번만 만들어서, 늘 최신 함수를 부르게 ref로 넘겨요 (동작 줄이기 설정이 바뀌어도 따라가요)
  // isClosing: 닫히는 중에는 밀기를 받지 않아요 (제자리로 돌아오다가 닫혀 툭 사라지지 않게)
  const isClosing = () => closingRef.current;
  const actionsRef = useRef({ close, startTimer, clearTimer, isClosing, reset });
  useLayoutEffect(() => {
    actionsRef.current = { close, startTimer, clearTimer, isClosing, reset };
  });

  // 콜백은 제스처 때만 불려서 렌더 중에 ref를 읽지 않아요 (린트가 구분하지 못해요)
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() =>
    PanResponder.create({
      // 위로 미는 움직임만 잡아요. 그냥 누르는 건 카드와 닫기 버튼이 받아요
      // Capture로 잡아야 카드를 누른 채 밀기 시작해도 바로 따라와요
      onMoveShouldSetPanResponderCapture: (_, gesture) =>
        !actionsRef.current.isClosing() && isSwipeUp(gesture),
      onMoveShouldSetPanResponder: (_, gesture) =>
        !actionsRef.current.isClosing() && isSwipeUp(gesture),
      // 미는 도중에는 다른 곳(스크롤 등)에 넘기지 않아요
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => actionsRef.current.clearTimer(),
      onPanResponderMove: (_, gesture) => {
        y.set(gesture.dy < 0 ? gesture.dy : gesture.dy * PULL_DOWN_RESISTANCE);
      },
      onPanResponderRelease: (_, gesture) => {
        // 미는 사이에 4초가 지나 닫히기 시작했으면 닫는 움직임에 맡겨요
        if (actionsRef.current.isClosing()) return;
        if (gesture.dy < -SWIPE_CLOSE_DISTANCE || gesture.vy < SWIPE_CLOSE_VELOCITY) {
          actionsRef.current.close({ swiped: true });
          return;
        }
        actionsRef.current.reset();
      },
      onPanResponderTerminate: () => {
        if (actionsRef.current.isClosing()) return;
        actionsRef.current.reset();
      },
    }),
  );

  useEffect(() => {
    if (!reduced) y.set(withTiming(0, { duration: duration.d6, easing: easing.out }));
    AccessibilityInfo.announceForAccessibility(`${label}, ${title}`);
    actionsRef.current.startTimer();
    let active = true;
    void AccessibilityInfo.isScreenReaderEnabled()
      .then((enabled) => {
        // 스크린리더가 켜져 있으면 떠 있는 시간을 다시 길게 잡아요 (밀고 있거나 닫히는 중이면 그대로)
        if (!active || !enabled) return;
        screenReaderRef.current = true;
        if (timerRef.current && !closingRef.current) actionsRef.current.startTimer();
      })
      .catch(() => undefined);
    return () => {
      active = false;
      actionsRef.current.clearTimer();
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
    // 카드가 처음 뜰 때만 움직여요. 새 알림은 key가 바뀌어 카드를 새로 그려요
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  const handlePress = () => {
    clearTimer();
    closingRef.current = true;
    onPress();
  };

  return (
    <Animated.View {...pan.panHandlers} style={[S.wrap, { top: topInset + space[1] }, animated]}>
      <View style={S.card}>
        <Press
          onPress={handlePress}
          scaleOnPress={false}
          accessibilityRole="button"
          accessibilityLabel={[label, title, body, '방금 전'].filter(Boolean).join(', ')}
          accessibilityHint="누르면 알림이 가리키는 화면을 열어요"
          style={S.content}
        >
          <View style={[S.iconCircle, { backgroundColor: tone.tint }]}>
            <Icon size={layout.notificationIconSize} color={tone.text} />
          </View>
          <View style={S.texts}>
            <View style={S.metaRow}>
              <Text variant="caption" style={[S.kind, { color: tone.label ?? tone.text }]}>
                {label}
              </Text>
              <Text variant="caption" color="textMuted">
                방금 전
              </Text>
            </View>
            <Text variant="label" color="ink" numberOfLines={2} style={S.title}>
              {title}
            </Text>
            {body ? (
              <Text variant="sheetCaption" color="textMuted" numberOfLines={2}>
                {body}
              </Text>
            ) : null}
          </View>
        </Press>
        <Press
          onPress={() => close()}
          accessibilityRole="button"
          accessibilityLabel="알림 닫기"
          style={S.close}
        >
          <XIcon size={layout.notificationCloseIconSize} color={color.textFaint} weight="bold" />
        </Press>
      </View>
    </Animated.View>
  );
}

const S = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: space[3],
    right: space[3],
    zIndex: 50,
  },
  card: {
    flexDirection: 'row',
    paddingVertical: space[3.5],
    paddingLeft: space[3.5],
    borderRadius: radius['2xl'],
    borderWidth: 1,
    borderColor: color.lineSoft,
    backgroundColor: color.surface,
    ...shadowCompat.menu,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    gap: space[3],
  },
  iconCircle: {
    width: layout.notificationIconCircleSize,
    height: layout.notificationIconCircleSize,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    minWidth: 0,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1.5],
  },
  kind: {
    fontWeight: '700',
  },
  title: {
    marginTop: space[0.5],
  },
  // 닫기 버튼은 44 크기로 누르기 쉽게 하고, 카드 안쪽 여백으로 살짝 들어가게 둬요
  close: {
    width: layout.minimumTouchTargetSize,
    height: layout.minimumTouchTargetSize,
    marginTop: -space[2.5],
    alignItems: 'center',
    justifyContent: 'center',
  },
});
