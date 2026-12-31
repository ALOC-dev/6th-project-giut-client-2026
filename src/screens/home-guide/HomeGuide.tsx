import { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  SlideInDown,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoMark } from '@/components/icons';
import { Button, Press, Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import { measureGuideTarget, type GuideRect, type GuideTargetKey } from './guideTargets';

// 차례대로 짚어주는 곳과 설명
// shiftY: 섹션 위쪽 여백 때문에 구멍이 떠 보여서, 그만큼 아래로 내려 짚어요
export const HOME_GUIDE_STEPS: { target: GuideTargetKey; message: string; shiftY?: number }[] = [
  {
    target: 'home.deadline',
    message: '일주일 안에 마감되는 공모전을 먼저 보여드려요.',
    shiftY: space[2],
  },
  {
    target: 'home.category',
    message: '공모전, 경진대회처럼 원하는 분야를 눌러 둘러보세요.',
    shiftY: space[2],
  },
  { target: 'tab.giuthub', message: '학과와 관심사를 보고 나와 맞는 팀원을 찾아요.' },
  { target: 'tab.team', message: '내 팀과 지원 현황을 보고, 친구를 초대해요.' },
];

const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);
const HOLE_MOVE = { duration: 400, easing: EASE_OUT };
// 짚는 곳이 화면 끝에 붙어 있어도 둥근 모서리가 보이게 띄우는 거리
const SCREEN_INSET = space[1];
const HOLE_RADIUS = 18;
const CARD_GAP = space[3];
// 설명 카드 대략 높이. 짚는 곳 아래에 이만큼 자리가 없으면 위에 놓아요
const CARD_SPACE = 132;

export type HomeGuideProps = {
  visible: boolean;
  // 끝까지 보거나 건너뛰었을 때
  onFinish: () => void;
  // 둘러보기를 누른 직후. 짚을 곳이 화면에 보이게 홈을 맨 위로 올려요
  onStartTour?: () => void;
};

/** 홈 첫 방문 안내. 환영 시트를 띄우고, 둘러보기를 누르면 홈의 네 곳을 차례로 짚어줘요. */
export function HomeGuide({ visible, onFinish, onStartTour }: HomeGuideProps) {
  // 0: 환영 시트, 1~4: 짚어주기
  const [step, setStep] = useState(0);
  const [hole, setHole] = useState<GuideRect | null>(null);

  // 다른 화면으로 가서 안내가 닫히면 다음에는 환영 시트부터 다시 보여줘요
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (!visible) {
      setStep(0);
      setHole(null);
    }
  }

  // 위치를 재는 중인 요청 번호와 끝냈는지. 재는 사이 버튼을 또 누르거나 안내가 닫히면
  // 늦게 온 결과로 단계를 바꾸거나 두 번 끝내지 않게 막아요
  const request = useRef(0);
  const measuring = useRef(false);
  const finished = useRef(false);
  const frame = useRef<number | null>(null);
  useEffect(() => {
    // 열릴 때마다 처음부터, 닫히면 재던 결과는 버려요
    request.current += 1;
    measuring.current = false;
    finished.current = false;
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    };
  }, [visible]);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    request.current += 1;
    onFinish();
  };

  // 짚을 곳을 재서 구멍을 옮겨요. 화면에 없는 곳은 건너뛰고, 더 짚을 곳이 없으면 끝내요
  const goTo = async (next: number) => {
    if (measuring.current || finished.current) return;
    measuring.current = true;
    const id = request.current;
    for (let index = next; index <= HOME_GUIDE_STEPS.length; index += 1) {
      const { target, shiftY = 0 } = HOME_GUIDE_STEPS[index - 1];
      const rect = await measureGuideTarget(target);
      if (id !== request.current) return;
      if (rect) {
        measuring.current = false;
        setHole({ ...rect, y: rect.y + shiftY });
        setStep(index);
        return;
      }
    }
    measuring.current = false;
    finish();
  };

  const startTour = () => {
    if (frame.current !== null || measuring.current) return;
    onStartTour?.();
    // 맨 위로 올라간 뒤의 위치를 재려고 한 프레임 기다려요
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      void goTo(1);
    });
  };

  const next = () => {
    if (step >= HOME_GUIDE_STEPS.length) finish();
    else void goTo(step + 1);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      // 안드로이드 뒤로 가기는 건너뛰기와 같아요
      onRequestClose={finish}
    >
      {step === 0 || !hole ? (
        <WelcomeSheet onStart={startTour} onSkip={finish} />
      ) : (
        <Spotlight
          hole={hole}
          step={step}
          message={HOME_GUIDE_STEPS[step - 1].message}
          onNext={next}
        />
      )}
    </Modal>
  );
}

function WelcomeSheet({ onStart, onSkip }: { onStart: () => void; onSkip: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={S.fill}>
      <Animated.View entering={FadeIn.duration(280)} style={[S.fill, S.welcomeDim]} />
      <Animated.View
        entering={SlideInDown.delay(300).duration(440).easing(EASE_OUT)}
        accessibilityViewIsModal
        accessibilityLabel="기웃 안내"
        style={[S.sheet, { paddingBottom: Math.max(insets.bottom, space[5]) }]}
      >
        <LogoMark width={76} height={57} />
        <Text variant="titleXl" accessibilityRole="header" style={S.sheetTitle}>
          기웃에 오신 걸 환영해요!
        </Text>
        <Text variant="inviteBody" color="textMuted" style={S.sheetBody}>
          공모전을 찾고, 함께할 팀원을 만나는 곳이에요.{'\n'}10초만 같이 둘러볼까요?
        </Text>
        <Button label="둘러보기" onPress={onStart} style={S.startButton} />
        <Press
          onPress={onSkip}
          accessibilityRole="button"
          accessibilityLabel="건너뛰기"
          style={S.skipButton}
        >
          <Text variant="bodyStrong" color="textMuted">
            건너뛰기
          </Text>
        </Press>
      </Animated.View>
    </View>
  );
}

type SpotlightProps = { hole: GuideRect; step: number; message: string; onNext: () => void };

const AnimatedPath = Animated.createAnimatedComponent(Path);

// 둥근 사각형 윤곽. 구멍 크기보다 모서리가 크면 줄여요
function roundedRectPath(x: number, y: number, width: number, height: number, radius: number) {
  'worklet';
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const right = x + width;
  const bottom = y + height;
  return (
    `M${x + r} ${y}H${right - r}A${r} ${r} 0 0 1 ${right} ${y + r}` +
    `V${bottom - r}A${r} ${r} 0 0 1 ${right - r} ${bottom}` +
    `H${x + r}A${r} ${r} 0 0 1 ${x} ${bottom - r}` +
    `V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
  );
}

function Spotlight({ hole, step, message, onNext }: SpotlightProps) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const x = Math.max(hole.x, SCREEN_INSET);
  const width = Math.min(hole.x + hole.width, screenWidth - SCREEN_INSET) - x;

  // 처음에는 바로 그 자리에 두고, 다음 곳으로 갈 때만 미끄러지게 옮겨요
  const placed = useRef(false);
  const holeX = useSharedValue(x);
  const holeY = useSharedValue(hole.y);
  const holeWidth = useSharedValue(width);
  const holeHeight = useSharedValue(hole.height);
  useEffect(() => {
    if (!placed.current) {
      placed.current = true;
      return;
    }
    holeX.set(withTiming(x, HOLE_MOVE));
    holeY.set(withTiming(hole.y, HOLE_MOVE));
    holeWidth.set(withTiming(width, HOLE_MOVE));
    holeHeight.set(withTiming(hole.height, HOLE_MOVE));
  }, [hole.height, hole.y, holeHeight, holeWidth, holeX, holeY, width, x]);
  // 화면 전체를 덮는 사각형에서 둥근 구멍을 빼서 그려요 (어느 안드로이드 버전에서나 그려져요)
  const dimProps = useAnimatedProps(() => ({
    d:
      `M0 0H${screenWidth}V${screenHeight}H0Z` +
      roundedRectPath(holeX.value, holeY.value, holeWidth.value, holeHeight.value, HOLE_RADIUS),
  }));

  // 짚는 곳 아래에 자리가 있으면 아래, 없으면 위에 설명을 놓아요
  const below = hole.y + hole.height + CARD_GAP + CARD_SPACE <= screenHeight;
  const cardPosition = below
    ? { top: hole.y + hole.height + CARD_GAP }
    : { bottom: screenHeight - hole.y + CARD_GAP };
  const last = step === HOME_GUIDE_STEPS.length;

  return (
    <View style={S.fill}>
      {/* 안내 중에는 뒤 화면을 누를 수 없어요 */}
      <View style={S.fill} />
      <Svg
        pointerEvents="none"
        width={screenWidth}
        height={screenHeight}
        style={S.fill}
        accessible={false}
      >
        <AnimatedPath animatedProps={dimProps} fill={color.overlaySpotlight} fillRule="evenodd" />
      </Svg>
      <View accessibilityViewIsModal accessibilityLabel="기웃 안내" style={[S.card, cardPosition]}>
        <Animated.View key={step} entering={FadeInDown.delay(150).duration(350).easing(EASE_OUT)}>
          <Text variant="body" color="ink" style={S.cardMessage}>
            {message}
          </Text>
        </Animated.View>
        <View style={S.cardFooter}>
          <Text
            variant="caption"
            color="brand"
            style={S.count}
            accessibilityLabel={`${HOME_GUIDE_STEPS.length}단계 중 ${step}단계`}
          >
            {`${step} / ${HOME_GUIDE_STEPS.length}`}
          </Text>
          <Press
            onPress={onNext}
            accessibilityRole="button"
            accessibilityLabel={last ? '시작하기' : '다음'}
            style={S.nextButton}
          >
            <Text variant="label" color="surface" style={S.nextLabel}>
              {last ? '시작하기' : '다음'}
            </Text>
          </Press>
        </View>
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  fill: StyleSheet.absoluteFill,
  welcomeDim: { backgroundColor: color.overlayGuide },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingTop: space[8] + space[2],
    paddingHorizontal: space[5],
    borderTopLeftRadius: radius.bottomSheet,
    borderTopRightRadius: radius.bottomSheet,
    backgroundColor: color.surface,
  },
  sheetTitle: { marginTop: space[4.5], textAlign: 'center' },
  sheetBody: { marginTop: space[2.5], textAlign: 'center' },
  startButton: { marginTop: space[6] },
  skipButton: {
    minHeight: 44,
    marginTop: space[1.5],
    paddingHorizontal: space[5],
    justifyContent: 'center',
  },
  card: {
    position: 'absolute',
    left: space[5],
    right: space[5],
    paddingTop: space[5],
    paddingRight: space[4],
    paddingBottom: space[3],
    paddingLeft: space[5],
    borderRadius: radius['2xl'],
    backgroundColor: color.surface,
  },
  cardMessage: { fontWeight: '500' },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space[3.5],
  },
  count: { fontWeight: '800' },
  nextButton: {
    minHeight: 44,
    marginLeft: 'auto',
    paddingHorizontal: space[5],
    borderRadius: radius.xl,
    backgroundColor: color.brand,
    justifyContent: 'center',
  },
  nextLabel: { fontWeight: '800' },
});
