import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { queryClient } from '@/api/queryClient';
import { configurePushNotifications } from '@/push';
import { installDevWarningFilter } from '@/utils/devWarningFilter';

if (__DEV__) installDevWarningFilter();
// 앱을 보고 있을 때 온 푸시도 배너로 띄워요
configurePushNotifications();

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={styles.container}>
        <KeyboardProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="oauth" options={{ animation: 'none' }} />
          </Stack>
        </KeyboardProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
