import React, { useEffect, useState } from 'react';
import { Animated, BackHandler, Image, Pressable, Text, View } from 'react-native';
import { color, layout, radius, shadow, space, text } from '@/theme';
import { EASE, useReducedMotion } from './motion';
import { CloseX, KakaoLoginArt } from '@/components/icons';

const APPLE_BUTTON = require('../../../assets/images/apple-login-ko-2x.png');

type Props = {
  open: boolean;
  onClose: () => void;
  onKakao: () => void;
  onApple: () => void;
  onTerms?: () => void;
  onPrivacy?: () => void;
  bottomInset?: number;
};

export default function LoginSheet({
  open,
  onClose,
  onKakao,
  onApple,
  onTerms,
  onPrivacy,
  bottomInset = 0,
}: Props) {
  const reduce = useReducedMotion();
  const [dim] = useState(() => new Animated.Value(open ? 1 : 0));
  const [up] = useState(() => new Animated.Value(open ? 1 : 0));
  const [fade] = useState(() => new Animated.Value(open ? 1 : 0));
  const [h, setH] = useState(360);

  useEffect(() => {
    if (!open) return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });

    return () => subscription.remove();
  }, [onClose, open]);

  useEffect(() => {
    const to = open ? 1 : 0;
    if (reduce === null) return;
    if (reduce) {
      dim.setValue(to);
      up.setValue(to);
      fade.setValue(to);
      return;
    }
    const a = Animated.parallel([
      Animated.timing(dim, {
        toValue: to,
        duration: 280,
        easing: EASE.ease,
        useNativeDriver: true,
      }),
      Animated.timing(up, { toValue: to, duration: 440, easing: EASE.out, useNativeDriver: true }),
      Animated.timing(fade, {
        toValue: to,
        duration: 260,
        easing: EASE.ease,
        useNativeDriver: true,
      }),
    ]);
    a.start();
    return () => a.stop();
  }, [dim, fade, open, reduce, up]);

  return (
    <>
      <Animated.View
        pointerEvents={open ? 'auto' : 'none'}
        accessibilityElementsHidden={!open}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          zIndex: 10,
          backgroundColor: color.overlayDim,
          opacity: dim,
        }}
      >
        <Pressable accessible={false} style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>
      <Animated.View
        pointerEvents={open ? 'auto' : 'none'}
        accessibilityViewIsModal
        accessibilityElementsHidden={!open}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
        accessibilityLabel="기웃 시작하기"
        onLayout={(e) => setH(e.nativeEvent.layout.height)}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 11,
          paddingTop: space[2.5],
          paddingHorizontal: space[5],
          paddingBottom: 30 + bottomInset,
          borderTopLeftRadius: radius.bottomSheet,
          borderTopRightRadius: radius.bottomSheet,
          backgroundColor: color.surface,
          ...shadow.bottomSheet,
          opacity: fade,
          transform: [
            { translateY: up.interpolate({ inputRange: [0, 1], outputRange: [h * 1.05, 0] }) },
          ],
        }}
      >
        <View
          style={{
            width: 38,
            height: 4,
            alignSelf: 'center',
            marginBottom: space[4.5],
            borderRadius: radius.full,
            backgroundColor: color.line,
          }}
        />
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            marginBottom: 22,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text
              accessibilityRole="header"
              style={[
                text.titleXl,
                { color: color.ink, fontSize: 22, letterSpacing: -0.7, lineHeight: 29.7 },
              ]}
            >
              기웃 시작하기
            </Text>
            <Text
              style={[
                text.caption,
                {
                  color: color.textMuted,
                  fontWeight: '400',
                  lineHeight: 19.5,
                  marginTop: space[1.5],
                },
              ]}
            >
              간편하게 로그인하고 함께할 팀을 찾아보세요.
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="로그인 창 닫기"
            hitSlop={7}
            style={{
              width: 34,
              height: 34,
              marginTop: -space[1],
              marginRight: -space[1.5],
              marginLeft: space[3],
              borderRadius: radius.full,
              backgroundColor: color.surfaceMuted,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CloseX />
          </Pressable>
        </View>

        <View style={{ gap: space[2.5] }}>
          <Pressable
            onPress={onKakao}
            accessibilityRole="button"
            accessibilityLabel="카카오로 로그인"
            style={{
              height: layout.socialLoginButtonHeight,
              borderRadius: radius.control,
              backgroundColor: color.authKakao,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <KakaoLoginArt />
          </Pressable>
          <Pressable
            onPress={onApple}
            accessibilityRole="button"
            accessibilityLabel="Apple로 로그인"
            style={{
              height: layout.socialLoginButtonHeight,
              borderRadius: radius.control,
              backgroundColor: color.onboardingPhoneFrame,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Image
              source={APPLE_BUTTON}
              style={{
                height: layout.socialLoginButtonHeight,
                width: 375,
                maxWidth: '100%',
              }}
              resizeMode="contain"
            />
          </Pressable>
        </View>

        <Text
          style={[
            text.badge,
            {
              color: color.textMuted,
              fontWeight: '400',
              letterSpacing: -0.25,
              lineHeight: 16.5,
              marginTop: space[3.5],
              textAlign: 'center',
            },
          ]}
        >
          가입 시{' '}
          <Text
            onPress={onTerms}
            accessibilityRole={onTerms ? 'link' : undefined}
            style={onTerms ? { textDecorationLine: 'underline' } : undefined}
          >
            이용약관
          </Text>
          과{' '}
          <Text
            onPress={onPrivacy}
            accessibilityRole={onPrivacy ? 'link' : undefined}
            style={onPrivacy ? { textDecorationLine: 'underline' } : undefined}
          >
            개인정보 처리방침
          </Text>
          에 동의하게 됩니다.
        </Text>
      </Animated.View>
    </>
  );
}
