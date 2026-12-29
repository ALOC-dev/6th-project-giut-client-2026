import * as AppleAuthentication from 'expo-apple-authentication';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, BackHandler, Pressable, Text, View } from 'react-native';
import { color, layout, radius } from '@/theme';
import { EASE, useReducedMotion } from './motion';
import { CloseX, KakaoLoginArt } from '@/components/icons';
import { loginSheetStyles as styles } from './LoginSheet.styles';

type Props = {
  open: boolean;
  isKakaoLoading?: boolean;
  isAppleLoading?: boolean;
  onClose: () => void;
  onKakao: () => void;
  onApple?: () => void;
  onTerms?: () => void;
  onPrivacy?: () => void;
  bottomInset?: number;
  // 제목 아래 안내. 들어온 곳에 따라 바꿔 써요
  description?: string;
};

export default function LoginSheet({
  open,
  isKakaoLoading = false,
  isAppleLoading = false,
  onClose,
  onKakao,
  onApple,
  onTerms,
  onPrivacy,
  bottomInset = 0,
  description = '간편하게 로그인하고 함께할 팀을 찾아보세요.',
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
        style={[styles.backdrop, { opacity: dim }]}
      >
        <Pressable accessible={false} style={styles.backdropPress} onPress={onClose} />
      </Animated.View>
      <Animated.View
        pointerEvents={open ? 'auto' : 'none'}
        accessibilityViewIsModal={open}
        accessibilityElementsHidden={!open}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
        onLayout={(e) => setH(e.nativeEvent.layout.height)}
        style={[
          styles.sheet,
          {
            paddingBottom: layout.bottomSheetContentBottomPadding + bottomInset,
            opacity: fade,
            transform: [
              { translateY: up.interpolate({ inputRange: [0, 1], outputRange: [h * 1.05, 0] }) },
            ],
          },
        ]}
      >
        <View style={styles.handle} />
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text accessibilityRole="header" style={styles.title}>
              기웃 시작하기
            </Text>
            <Text style={styles.description}>{description}</Text>
          </View>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="로그인 창 닫기"
            hitSlop={7}
            style={styles.closeButton}
          >
            <CloseX />
          </Pressable>
        </View>

        <View style={styles.buttonGroup}>
          <Pressable
            onPress={onKakao}
            disabled={isKakaoLoading}
            accessibilityRole="button"
            accessibilityLabel="카카오로 로그인"
            accessibilityState={{ busy: isKakaoLoading, disabled: isKakaoLoading }}
            style={[styles.authButton, styles.kakaoButton]}
          >
            {isKakaoLoading ? (
              <View style={styles.loadingContent}>
                <ActivityIndicator color={color.ink} />
                <Text style={styles.loadingText}>로그인 중...</Text>
              </View>
            ) : (
              <KakaoLoginArt />
            )}
          </Pressable>
          {onApple && (
            <View style={styles.appleButtonWrap}>
              <AppleAuthentication.AppleAuthenticationButton
                buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
                buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                cornerRadius={radius.control}
                onPress={onApple}
                accessibilityState={{ busy: isAppleLoading, disabled: isAppleLoading }}
                style={styles.appleButton}
              />
              {isAppleLoading && (
                <View
                  accessible
                  accessibilityLabel="Apple 로그인 중"
                  accessibilityState={{ busy: true }}
                  style={styles.appleLoading}
                >
                  <ActivityIndicator color={color.surface} />
                  <Text style={styles.appleLoadingText}>로그인 중...</Text>
                </View>
              )}
            </View>
          )}
        </View>

        <Text style={styles.legal}>
          가입 시{' '}
          <Text
            onPress={onTerms}
            accessibilityRole={onTerms ? 'link' : undefined}
            style={onTerms ? styles.legalLink : undefined}
          >
            이용약관
          </Text>
          과{' '}
          <Text
            onPress={onPrivacy}
            accessibilityRole={onPrivacy ? 'link' : undefined}
            style={onPrivacy ? styles.legalLink : undefined}
          >
            개인정보 처리방침
          </Text>
          에 동의하게 됩니다.
        </Text>
      </Animated.View>
    </>
  );
}
