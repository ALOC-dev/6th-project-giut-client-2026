import React, { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Animated, Easing, Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  FeGaussianBlur,
  Filter,
  G,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { color, space } from '@/theme';
import { EASE, bake, useEnter, useLoop, useReducedMotion, useScreenReaderEnabled } from './motion';
import { LogoMark } from '@/components/icons';
import IntroLogo from './IntroLogo';
import DemoPhone, { PHONE_H, PHONE_W } from './DemoPhone';
import LoginSheet from './LoginSheet';
import { onboardingStyles as styles } from './OnboardingScreen.styles';

const EASE_OUT = Easing.bezier(0, 0, 0.58, 1);
const INTRO_TIMING = {
  complete: 7400,
  brand: { delay: 4200, duration: 620 },
  title: { delay: 4550, duration: 680 },
  description: { delay: 4850, duration: 680 },
} as const;
const SHOWCASE_TOP_OFFSET = 142;
const SHOWCASE_BOTTOM_OFFSET = 100;
const AMBIENT_GLOW_WIDTH = 340;
const AMBIENT_GLOW_HEIGHT = 480;
const ONBOARDING_INTRO_SEEN_KEY = '@giut/onboarding-intro-seen';

export type OnboardingStage = '처음부터' | '둘러보기' | '로그인 시트';

type Props = {
  stage?: OnboardingStage;
  isKakaoLoading?: boolean;
  isAppleLoading?: boolean;
  onKakao: () => void;
  onApple?: () => void;
  onTerms?: () => void;
  onPrivacy?: () => void;
  topInset?: number;
  bottomInset?: number;
};

export default function OnboardingScreen(props: Props) {
  const [hasSeenIntro, setHasSeenIntro] = useState<boolean | null>(
    props.stage === undefined ? null : false,
  );

  useEffect(() => {
    if (props.stage !== undefined) return;

    let active = true;
    AsyncStorage.getItem(ONBOARDING_INTRO_SEEN_KEY)
      .then((value) => {
        if (active) setHasSeenIntro(value === 'true');
      })
      .catch(() => {
        if (active) setHasSeenIntro(false);
      });

    return () => {
      active = false;
    };
  }, [props.stage]);

  if (hasSeenIntro === null) return <View style={styles.screen} />;

  const resolvedStage = props.stage ?? '처음부터';

  return (
    <OnboardingContent
      {...props}
      key={resolvedStage}
      stage={resolvedStage}
      canSkipIntro={props.stage === undefined && hasSeenIntro}
      rememberIntro={props.stage === undefined}
    />
  );
}

function OnboardingContent({
  stage,
  canSkipIntro,
  rememberIntro,
  isKakaoLoading = false,
  isAppleLoading = false,
  onKakao,
  onApple,
  onTerms,
  onPrivacy,
  topInset = 44,
  bottomInset = 0,
}: Props & { stage: OnboardingStage; canSkipIntro: boolean; rememberIntro: boolean }) {
  const { width: W, height: H } = useWindowDimensions();
  const reduce = useReducedMotion();
  const screenReaderEnabled = useScreenReaderEnabled();
  const [done, setDone] = useState(stage !== '처음부터');
  const [sheet, setSheet] = useState(stage === '로그인 시트');
  const skipHint = useEnter(300, EASE.out, 500, canSkipIntro);
  const handleCloseSheet = useCallback(() => setSheet(false), []);
  const finishIntro = useCallback(() => {
    setDone(true);
    if (rememberIntro) {
      void AsyncStorage.setItem(ONBOARDING_INTRO_SEEN_KEY, 'true').catch(() => undefined);
    }
  }, [rememberIntro]);

  useEffect(() => {
    if (stage !== '처음부터' || reduce === null || screenReaderEnabled === null) return;
    const tm = setTimeout(finishIntro, reduce || screenReaderEnabled ? 0 : INTRO_TIMING.complete);
    return () => clearTimeout(tm);
  }, [finishIntro, reduce, screenReaderEnabled, stage]);

  const [d] = useState(() => new Animated.Value(done ? 1 : 0));
  const [introOut] = useState(() => new Animated.Value(done ? 1 : 0));
  const [brandMove] = useState(() => new Animated.Value(done ? 1 : 0));
  const [brandFade] = useState(() => new Animated.Value(done ? 1 : 0));
  const [sumOp] = useState(() => new Animated.Value(done ? 1 : 0));
  const [sumY] = useState(() => new Animated.Value(done ? 1 : 0));
  const [showOp] = useState(() => new Animated.Value(done ? 1 : 0));
  const [showY] = useState(() => new Animated.Value(done ? 1 : 0));
  const [btnOp] = useState(() => new Animated.Value(done ? 1 : 0));
  const [btnY] = useState(() => new Animated.Value(done ? 1 : 0));
  useEffect(() => {
    const to = done ? 1 : 0;
    const all = [d, introOut, brandMove, brandFade, sumOp, sumY, showOp, showY, btnOp, btnY];
    if (reduce === null) return;
    if (reduce) {
      all.forEach((v) => v.setValue(to));
      return;
    }
    if (!done) {
      all.forEach((v) => v.setValue(0));
      return;
    }
    const go = (
      v: Animated.Value,
      duration: number,
      delay: number,
      easing: (x: number) => number,
    ) => Animated.timing(v, { toValue: to, duration, delay, easing, useNativeDriver: true });
    const a = Animated.parallel([
      go(introOut, 240, 0, EASE.ease),
      go(d, 360, 0, EASE.ease),
      go(brandMove, 1000, 0, EASE.out),
      go(brandFade, 320, 0, EASE.ease),
      go(sumOp, 520, 1000, EASE.ease),
      go(sumY, 620, 920, EASE.out),
      go(showOp, 600, 1050, EASE.ease),
      go(showY, 800, 980, EASE.out),
      go(btnOp, 600, 1080, EASE.ease),
      go(btnY, 800, 1000, EASE.out),
    ]);
    a.start();
    return () => a.stop();
  }, [brandFade, brandMove, btnOp, btnY, d, done, introOut, reduce, showOp, showY, sumOp, sumY]);

  const [brand, setBrand] = useState({ w: 70, h: 22 });
  const brandTop = topInset + space[4.5];
  const startX = W / 2 - brand.w / 2 - space[5];
  const startY = H / 2 - brand.h / 2 - brandTop;
  const [introH, setIntroH] = useState(280);
  const showcaseTop = topInset + SHOWCASE_TOP_OFFSET;
  const showcaseBottom = SHOWCASE_BOTTOM_OFFSET + bottomInset;
  const availableShowcaseHeight = Math.max(0, H - showcaseTop - showcaseBottom);
  const availableShowcaseWidth = Math.max(0, W - 32);
  const phoneScale = Math.min(
    0.9,
    availableShowcaseHeight / PHONE_H,
    availableShowcaseWidth / PHONE_W,
  );

  return (
    <View style={styles.screen}>
      <View
        style={styles.content}
        accessibilityElementsHidden={sheet}
        importantForAccessibility={sheet ? 'no-hide-descendants' : 'auto'}
      >
        <DriftingBackground w={W} h={H} />

        <Animated.View
          pointerEvents={done ? 'none' : 'auto'}
          style={[
            styles.introOverlay,
            { opacity: introOut.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) },
          ]}
        >
          <View
            onLayout={(event) => setIntroH(event.nativeEvent.layout.height)}
            style={[styles.introContent, { transform: [{ translateY: -introH * 0.04 }] }]}
          >
            <IntroLogo />
            <CopyIn delay={INTRO_TIMING.brand.delay} ms={INTRO_TIMING.brand.duration}>
              <Text style={styles.introBrand}>기웃</Text>
            </CopyIn>
            <Animated.View
              style={[
                styles.introCopy,
                {
                  opacity: d.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                  transform: [
                    { translateY: d.interpolate({ inputRange: [0, 1], outputRange: [0, -12] }) },
                  ],
                },
              ]}
            >
              <CopyIn delay={INTRO_TIMING.title.delay} ms={INTRO_TIMING.title.duration}>
                <Text accessibilityRole="header" style={styles.introTitle}>
                  함께할 팀을 찾으러 가볼까요?
                </Text>
              </CopyIn>
              <CopyIn delay={INTRO_TIMING.description.delay} ms={INTRO_TIMING.description.duration}>
                <Text style={styles.introDescription}>
                  {'관심 있는 공모전을 둘러보고,\n마음이 맞는 팀원과 연결해 보세요.'}
                </Text>
              </CopyIn>
            </Animated.View>
          </View>

          {canSkipIntro && !done ? (
            <Animated.View
              style={[
                styles.introSkipWrap,
                {
                  bottom: space[4] + bottomInset,
                  opacity: skipHint,
                  transform: [
                    {
                      translateY: skipHint.interpolate({
                        inputRange: [0, 1],
                        outputRange: [8, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Pressable
                onPress={finishIntro}
                accessibilityRole="button"
                accessibilityLabel="인트로 건너뛰기"
                hitSlop={10}
                style={styles.introSkip}
              >
                <Text style={styles.introSkipText}>탭해서 건너뛰기</Text>
              </Pressable>
            </Animated.View>
          ) : null}
        </Animated.View>

        <Animated.View
          accessibilityLabel="기웃"
          pointerEvents="none"
          onLayout={(e) =>
            setBrand({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })
          }
          style={[
            styles.brand,
            {
              top: brandTop,
              opacity: brandFade,
              transform: [
                {
                  translateX: brandMove.interpolate({
                    inputRange: [0, 1],
                    outputRange: [startX, 0],
                  }),
                },
                {
                  translateY: brandMove.interpolate({
                    inputRange: [0, 1],
                    outputRange: [startY, 0],
                  }),
                },
                { scale: brandMove.interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) },
              ],
            },
          ]}
        >
          <Text style={styles.brandText}>기웃</Text>
          <LogoMark width={27} height={22} />
        </Animated.View>

        <Animated.Text
          style={[
            styles.summary,
            {
              top: topInset + 62,
              opacity: sumOp,
              transform: [
                { translateY: sumY.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
              ],
            },
          ]}
        >
          {'함께할 팀을 찾는\n가장 쉬운 방법'}
        </Animated.Text>

        <Animated.View
          pointerEvents="none"
          accessibilityElementsHidden={!done}
          importantForAccessibility={done ? 'auto' : 'no-hide-descendants'}
          style={[
            styles.showcase,
            {
              top: showcaseTop,
              bottom: showcaseBottom,
              opacity: showOp,
              transform: [
                { translateY: showY.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
              ],
            },
          ]}
        >
          <AmbientGlow />
          <DemoPhone running={done && reduce === false} displayScale={phoneScale} />
        </Animated.View>

        <Animated.View
          pointerEvents={done ? 'auto' : 'none'}
          style={[
            styles.ctaWrap,
            {
              bottom: space[4] + bottomInset,
              opacity: btnOp,
              transform: [
                { translateY: btnY.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
              ],
            },
          ]}
        >
          <Pressable
            onPress={() => done && setSheet(true)}
            disabled={!done}
            accessibilityRole="button"
            accessibilityState={{ disabled: !done }}
            style={styles.cta}
          >
            <Text style={styles.ctaText}>기웃 시작하기</Text>
          </Pressable>
        </Animated.View>
      </View>

      <LoginSheet
        open={sheet}
        isKakaoLoading={isKakaoLoading}
        isAppleLoading={isAppleLoading}
        onClose={handleCloseSheet}
        onKakao={onKakao}
        onApple={onApple}
        onTerms={onTerms}
        onPrivacy={onPrivacy}
        bottomInset={bottomInset}
      />
    </View>
  );
}

function CopyIn({ delay, ms, children }: { delay: number; ms: number; children: React.ReactNode }) {
  const [v] = useState(() => new Animated.Value(0));
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce === null) return;
    if (reduce) {
      v.setValue(1);
      return;
    }
    v.setValue(0);
    const a = Animated.timing(v, {
      toValue: 1,
      duration: ms,
      delay,
      easing: EASE_OUT,
      useNativeDriver: true,
    });
    a.start();
    return () => a.stop();
  }, [delay, ms, reduce, v]);
  return (
    <Animated.View
      style={{
        opacity: v,
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

function DriftingBackground({ w, h }: { w: number; h: number }) {
  const [v] = useState(() => new Animated.Value(0));
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce !== false) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, {
          toValue: 1,
          duration: 12000,
          easing: EASE.inOut,
          useNativeDriver: true,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: 12000,
          easing: EASE.inOut,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduce, v]);
  const BW = w * 1.8,
    BH = h * 1.8;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.driftingBackground,
        {
          width: BW,
          height: BH,
          transform: [
            { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, -(BW - w)] }) },
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-(BH - h), 0] }) },
          ],
        },
      ]}
    >
      <Svg width={BW} height={BH}>
        <Defs>
          <LinearGradient id="bgLin" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0.08" stopColor={color.onboardingBackgroundStart} />
            <Stop offset="0.48" stopColor={color.onboardingBackgroundMiddle} />
            <Stop offset="1" stopColor={color.onboardingBackgroundEnd} />
          </LinearGradient>
          <RadialGradient id="bgA" cx="18%" cy="78%" r="42%">
            <Stop offset="0" stopColor={color.onboardingGlowBlue} stopOpacity="0.72" />
            <Stop offset="1" stopColor={color.onboardingGlowBlue} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="bgB" cx="82%" cy="20%" r="40%">
            <Stop offset="0" stopColor={color.onboardingGlowPurple} stopOpacity="0.7" />
            <Stop offset="1" stopColor={color.onboardingGlowPurple} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width={BW} height={BH} fill="url(#bgLin)" />
        <Rect width={BW} height={BH} fill="url(#bgA)" />
        <Rect width={BW} height={BH} fill="url(#bgB)" />
      </Svg>
    </Animated.View>
  );
}

const AMB_OP = bake([0, 50, 100], [0.55, 0.9, 0.55], EASE.inOut);
const AMB_SC = bake([0, 50, 100], [0.94, 1.06, 0.94], EASE.inOut);

function AmbientGlow() {
  const v = useLoop(7000);
  const width = AMBIENT_GLOW_WIDTH;
  const height = AMBIENT_GLOW_HEIGHT;
  const padding = 60;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ambientGlow,
        {
          width: width + padding * 2,
          height: height + padding * 2,
          opacity: v.interpolate(AMB_OP),
          transform: [{ scale: v.interpolate(AMB_SC) }],
        },
      ]}
    >
      <Svg width={width + padding * 2} height={height + padding * 2}>
        <Defs>
          <Filter id="ambBlur" x="-20%" y="-20%" width="140%" height="140%">
            <FeGaussianBlur stdDeviation={20} />
          </Filter>
          <RadialGradient
            id="ambA"
            cx={padding + width * 0.38}
            cy={padding + height * 0.28}
            r={Math.hypot(width, height) * 0.34 * 0.62}
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor={color.surface} stopOpacity="0.92" />
            <Stop offset="1" stopColor={color.surface} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient
            id="ambB"
            cx={padding + width * 0.6}
            cy={padding + height * 0.62}
            r={Math.hypot(width, height) * 0.66 * 0.62}
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor={color.brandGradientStart} stopOpacity="0.42" />
            <Stop offset="1" stopColor={color.brandGradientStart} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <G filter="url(#ambBlur)">
          <Ellipse
            cx={padding + width / 2}
            cy={padding + height / 2}
            rx={width / 2}
            ry={height / 2}
            fill="url(#ambB)"
          />
          <Ellipse
            cx={padding + width / 2}
            cy={padding + height / 2}
            rx={width / 2}
            ry={height / 2}
            fill="url(#ambA)"
          />
        </G>
      </Svg>
    </Animated.View>
  );
}
