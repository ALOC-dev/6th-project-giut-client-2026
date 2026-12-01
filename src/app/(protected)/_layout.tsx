import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { setAuthExpiredHandler } from '@/api/client';
import { restoreAuthSession } from '@/auth';
import { color, layout, radius, space, text } from '@/theme';

type AuthBootstrapState = 'loading' | 'ready' | 'unavailable';

export default function ProtectedLayout() {
  const [authState, setAuthState] = useState<AuthBootstrapState>('loading');
  const [authRetryKey, setAuthRetryKey] = useState(0);

  useEffect(() => {
    setAuthExpiredHandler(() => router.replace('/onboarding'));
    return () => setAuthExpiredHandler(null);
  }, []);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const result = await restoreAuthSession();
      if (!active) return;

      if (result === 'unauthenticated') {
        router.replace('/onboarding');
        return;
      }

      setAuthState(result === 'authenticated' ? 'ready' : 'unavailable');
    };

    void restoreSession();

    return () => {
      active = false;
    };
  }, [authRetryKey]);

  const retryAuthRestore = () => {
    setAuthState('loading');
    setAuthRetryKey((current) => current + 1);
  };

  if (authState !== 'ready') {
    return (
      <View style={styles.authLoading}>
        {authState === 'loading' ? (
          <View accessibilityRole="progressbar" accessibilityLabel="로그인 상태 확인 중">
            <ActivityIndicator color={color.brand} />
          </View>
        ) : (
          <View style={styles.authError} accessibilityRole="alert">
            <Text style={styles.authErrorTitle}>인터넷 연결을 확인해 주세요</Text>
            <Text style={styles.authErrorBody}>로그인 상태를 확인하지 못했어요.</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="로그인 상태 다시 확인"
              onPress={retryAuthRestore}
              style={({ pressed }) => [styles.retryButton, pressed && styles.retryButtonPressed]}
            >
              <Text style={styles.retryButtonText}>다시 시도</Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="profile-edit"
        options={{
          presentation: 'fullScreenModal',
          animation: 'slide_from_bottom',
          gestureEnabled: false,
        }}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  authLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.surface,
  },
  authError: {
    alignItems: 'center',
    paddingHorizontal: space[6],
  },
  authErrorTitle: {
    ...text.titleSm,
    color: color.ink,
    textAlign: 'center',
  },
  authErrorBody: {
    ...text.body,
    marginTop: space[1],
    color: color.textMuted,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: layout.minimumTouchTargetSize,
    marginTop: space[5],
    paddingHorizontal: space[6],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: color.brand,
  },
  retryButtonPressed: {
    backgroundColor: color.brandStrong,
  },
  retryButtonText: {
    ...text.label,
    color: color.surface,
  },
});
