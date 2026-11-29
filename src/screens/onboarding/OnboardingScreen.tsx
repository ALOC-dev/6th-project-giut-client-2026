/**
 * 기웃 온보딩 + 로그인 바텀시트 (Claude Design 캔버스 '기웃 온보딩 · 로그인' 그대로)
 *
 * 흐름
 *  0 ~ 7.4s  인트로: 마크가 그려지고 '기웃' → 제목 → 설명이 차례로 (IntroLogo)
 *  7.4s      인트로가 사라지고 '기웃'이 왼쪽 위로 날아가 작아짐(1s),
 *            요약 제목(1s 뒤) · 둘러보기 휴대폰(1.05s 뒤) · 시작 버튼(1.08s 뒤)이 올라옴
 *  이후      작은 휴대폰 속에서 커서가 홈 → 공모전 목록 → 홈 → 기웃허브를 계속 눌러 봄 (DemoPhone)
 *  버튼      '기웃 시작하기' → 로그인 바텀시트 (LoginSheet)
 */
import React, { useEffect, useState } from 'react';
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
import { color, text } from '@/theme';
import { EASE, bake, useLoop, useReducedMotion } from './motion';
import { LogoMark } from '@/components/icons/OnboardingIcons';
import IntroLogo from './IntroLogo';
import DemoPhone from './DemoPhone';
import LoginSheet from './LoginSheet';

/** CSS ease-out */
const EASE_OUT = Easing.bezier(0, 0, 0.58, 1);
const INTRO_MS = 7400;

export type OnboardingStage = '처음부터' | '둘러보기' | '로그인 시트';

type Props = {
  /** 처음부터(인트로부터) · 둘러보기(인트로 건너뜀) · 로그인 시트(시트 열린 채) */
  stage?: OnboardingStage;
  onKakao?: () => void;
  onApple?: () => void;
  onTerms?: () => void;
  onPrivacy?: () => void;
  /** 상태 표시줄 높이 — 캔버스 기준 44 */
  topInset?: number;
  /** 홈 인디케이터 여백 — 캔버스 기준 0 */
  bottomInset?: number;
};

export default function OnboardingScreen({
  stage = '처음부터',
  onKakao,
  onApple,
  onTerms,
  onPrivacy,
  topInset = 44,
  bottomInset = 0,
}: Props) {
  const { width: W, height: H } = useWindowDimensions();
  const reduce = useReducedMotion();
  const [done, setDone] = useState(stage !== '처음부터');
  const [sheet, setSheet] = useState(stage === '로그인 시트');

  useEffect(() => {
    if (stage !== '처음부터') return;
    const tm = setTimeout(() => setDone(true), reduce ? 700 : INTRO_MS);
    return () => clearTimeout(tm);
  }, [stage, reduce]);

  // done 0→1 전환들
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
  }, [brandFade, brandMove, btnOp, btnY, d, done, introOut, showOp, showY, sumOp, sumY]);

  // 왼쪽 위로 날아가는 '기웃' — 가운데에서 2.2배로 시작
  const [brand, setBrand] = useState({ w: 70, h: 22 });
  const brandTop = topInset + 18;
  const startX = W / 2 - brand.w / 2 - 20;
  const startY = H / 2 - brand.h / 2 - brandTop;
  const [introH, setIntroH] = useState(280);

  return (
    <View
      style={{ flex: 1, overflow: 'hidden', backgroundColor: color.onboardingBackgroundMiddle }}
    >
      <DriftingBackground w={W} h={H} />

      {/* 1. 인트로 */}
      <Animated.View
        pointerEvents={done ? 'none' : 'auto'}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          zIndex: 2,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: introOut.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
        }}
      >
        <View
          onLayout={(event) => setIntroH(event.nativeEvent.layout.height)}
          style={{ width: 350, alignItems: 'center', transform: [{ translateY: -introH * 0.04 }] }}
        >
          <IntroLogo />
          <CopyIn delay={4200} ms={620}>
            <Text
              style={[
                text.titleXl,
                { color: color.brand, fontSize: 28, letterSpacing: -1.5, lineHeight: 28 },
                { marginTop: 20 },
              ]}
            >
              기웃
            </Text>
          </CopyIn>
          <Animated.View
            style={{
              alignItems: 'center',
              opacity: d.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
              transform: [
                { translateY: d.interpolate({ inputRange: [0, 1], outputRange: [0, -12] }) },
              ],
            }}
          >
            <CopyIn delay={4550} ms={680}>
              <Text
                accessibilityRole="header"
                style={[
                  text.titleXl,
                  { color: color.ink, letterSpacing: -1, lineHeight: 33.6, textAlign: 'center' },
                  { marginTop: 18 },
                ]}
              >
                함께할 팀을 찾으러 가볼까요?
              </Text>
            </CopyIn>
            <CopyIn delay={4850} ms={680}>
              <Text
                style={[
                  {
                    ...text.label,
                    color: color.textMuted,
                    fontWeight: '500',
                    letterSpacing: -0.35,
                    lineHeight: 24.75,
                    textAlign: 'center',
                  },
                  { marginTop: 12 },
                ]}
              >
                {'관심 있는 공모전을 둘러보고,\n마음이 맞는 팀원과 연결해 보세요.'}
              </Text>
            </CopyIn>
          </Animated.View>
        </View>
      </Animated.View>

      {/* 2. 왼쪽 위로 날아가 작아지는 이름 */}
      <Animated.View
        accessibilityLabel="기웃"
        pointerEvents="none"
        onLayout={(e) =>
          setBrand({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })
        }
        style={{
          position: 'absolute',
          zIndex: 4,
          left: 20,
          top: brandTop,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          transformOrigin: 'left top',
          opacity: brandFade,
          transform: [
            { translateX: brandMove.interpolate({ inputRange: [0, 1], outputRange: [startX, 0] }) },
            { translateY: brandMove.interpolate({ inputRange: [0, 1], outputRange: [startY, 0] }) },
            { scale: brandMove.interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) },
          ],
        }}
      >
        <Text style={[text.titleLg, { color: color.brand, letterSpacing: -1, lineHeight: 22 }]}>
          기웃
        </Text>
        <LogoMark width={27} height={22} />
      </Animated.View>

      <Animated.Text
        style={[
          text.titleXl,
          { color: color.ink, fontSize: 26, letterSpacing: -1, lineHeight: 35.1 },
          {
            position: 'absolute',
            zIndex: 3,
            top: topInset + 62,
            left: 20,
            right: 20,
            opacity: sumOp,
            transform: [
              { translateY: sumY.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
            ],
          },
        ]}
      >
        {'함께할 팀을 찾는\n가장 쉬운 방법'}
      </Animated.Text>

      {/* 3. 둘러보기 */}
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden={!done}
        importantForAccessibility={done ? 'auto' : 'no-hide-descendants'}
        style={{
          position: 'absolute',
          zIndex: 1,
          top: topInset + 142,
          left: 0,
          right: 0,
          bottom: 100 + bottomInset,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: showOp,
          transform: [
            { translateY: showY.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
          ],
        }}
      >
        <AmbientGlow />
        <DemoPhone running={done && !reduce} />
      </Animated.View>

      <Animated.View
        pointerEvents={done ? 'auto' : 'none'}
        style={{
          position: 'absolute',
          zIndex: 3,
          left: 20,
          right: 20,
          bottom: 16 + bottomInset,
          opacity: btnOp,
          transform: [
            { translateY: btnY.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
          ],
        }}
      >
        <Pressable
          onPress={() => done && setSheet(true)}
          disabled={!done}
          accessibilityRole="button"
          style={{
            height: 56,
            borderRadius: 16,
            backgroundColor: color.brand,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: color.brand,
            shadowOpacity: 0.22,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 12 },
            elevation: 6,
          }}
        >
          <Text style={[text.button, { color: color.surface, letterSpacing: -0.35 }]}>
            기웃 시작하기
          </Text>
        </Pressable>
      </Animated.View>

      {/* 4. 로그인 바텀시트 */}
      <LoginSheet
        open={sheet}
        onClose={() => setSheet(false)}
        onKakao={onKakao}
        onApple={onApple}
        onTerms={onTerms}
        onPrivacy={onPrivacy}
        bottomInset={bottomInset}
      />
    </View>
  );
}

/** copyIn — 12px 아래에서 올라오며 나타남 (CSS ease-out) */
function CopyIn({ delay, ms, children }: { delay: number; ms: number; children: React.ReactNode }) {
  const [v] = useState(() => new Animated.Value(0));
  const reduce = useReducedMotion();
  useEffect(() => {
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

/**
 * 배경 — 흰색 → 연한 파랑 대각선 + 왼쪽 아래 파랑·오른쪽 위 보라 빛.
 * 캔버스처럼 180% 크기로 깔고 12초에 걸쳐 왼쪽 아래 ↔ 오른쪽 위로 천천히 오간다.
 */
function DriftingBackground({ w, h }: { w: number; h: number }) {
  const [v] = useState(() => new Animated.Value(0));
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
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
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: BW,
        height: BH,
        transform: [
          { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, -(BW - w)] }) },
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-(BH - h), 0] }) },
        ],
      }}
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

/** 휴대폰 뒤 은은한 빛 — 7s 숨쉬기 */
function AmbientGlow() {
  const v = useLoop(7000);
  const width = 340;
  const height = 480;
  const padding = 60;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        zIndex: 0,
        width: width + padding * 2,
        height: height + padding * 2,
        opacity: v.interpolate(AMB_OP),
        transform: [{ scale: v.interpolate(AMB_SC) }],
      }}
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
