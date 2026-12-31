import { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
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

  // 짚을 곳을 재서 구멍을 옮겨요. 화면에 없는 곳은 건너뛰고, 더 짚을 곳이 없으면 끝내요
  const goTo = async (next: number) => {
    for (let index = next; index <= HOME_GUIDE_STEPS.length; index += 1) {
      const { target, shiftY = 0 } = HOME_GUIDE_STEPS[index - 1];
      const rect = await measureGuideTarget(target);
      if (rect) {
        setHole({ ...rect, y: rect.y + shiftY });
        setStep(index);
        return;
      }
    }
    onFinish();
  };

  const startTour = () => {
    onStartTour?.();
    // 맨 위로 올라간 뒤의 위치를 재려고 한 프레임 기다려요
    requestAnimationFrame(() => void goTo(1));
  };

  const next = () => {
    if (step >= HOME_GUIDE_STEPS.length) onFinish();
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
      onRequestClose={onFinish}
    >
      {step === 0 || !hole ? (
        <WelcomeSheet onStart={startTour} onSkip={onFinish} />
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
  const holeStyle = useAnimatedStyle(() => ({
    left: holeX.value,
    top: holeY.value,
    width: holeWidth.value,
    height: holeHeight.value,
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
      <Animated.View pointerEvents="none" style={[S.hole, holeStyle]} />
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
  hole: {
    position: 'absolute',
    borderRadius: HOLE_RADIUS,
    // 구멍 밖을 큰 그림자로 덮어서 짚는 곳만 밝게 남겨요
    boxShadow: `0 0 0 2000px ${color.overlaySpotlight}`,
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
