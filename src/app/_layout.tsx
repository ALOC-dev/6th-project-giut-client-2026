import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { setAuthExpiredHandler } from '@/api/client';
import { restoreAuthSession } from '@/auth';
import { color } from '@/theme';

export default function RootLayout() {
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    setAuthExpiredHandler(() => router.replace('/onboarding'));
    return () => setAuthExpiredHandler(null);
  }, []);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const authenticated = await restoreAuthSession();
      if (!active) return;

      if (!authenticated) {
        router.replace('/onboarding');
      }
      setAuthReady(true);
    };

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <View style={styles.container}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="oauth" options={{ animation: 'none' }} />
            {/* 아래에서 올라와 화면 전체를 덮어요. 쓰던 내용이 날아가지 않게 쓸어내려 닫기는 막아요 */}
            <Stack.Screen
              name="profile-edit"
              options={{
                presentation: 'fullScreenModal',
                animation: 'slide_from_bottom',
                gestureEnabled: false,
              }}
            />
          </Stack>

          {!authReady && (
            <View
              style={styles.authLoading}
              accessibilityRole="progressbar"
              accessibilityLabel="로그인 상태 확인 중"
            >
              <ActivityIndicator color={color.brand} />
            </View>
          )}
        </View>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: color.surface,
  },
  authLoading: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.surface,
  },
});
