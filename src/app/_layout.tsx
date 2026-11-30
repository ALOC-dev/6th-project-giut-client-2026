import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { setAuthExpiredHandler } from '@/api/client';

export default function RootLayout() {
  useEffect(() => {
    setAuthExpiredHandler(() => router.replace('/onboarding'));
    return () => setAuthExpiredHandler(null);
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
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
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
