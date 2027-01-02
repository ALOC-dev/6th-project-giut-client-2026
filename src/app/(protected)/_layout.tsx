import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { addAuthExpiredHandler } from '@/api/client';
import { restoreAuthSession, type AuthSessionRestoreResult } from '@/auth';
import { AppIconBadge, InAppNotificationHost, setAppIconBadge, usePushNotifications } from '@/push';
import { color, layout, radius, space, text } from '@/theme';
import { VerifyRequiredHost } from '@/verification';

// 링크로 팀 상세 같은 화면에 바로 들어와도 맨 아래에 탭 화면을 깔아요
// 없으면 dismissTo('/team')나 dismiss(2)가 내려갈 곳을 못 찾아, 닫았어야 할 화면이 뒤로 가기에 남아요
// 앱 안에서 이동할 때(로그인 뒤 프로필 만들기 등)는 쓰이지 않아요
export const unstable_settings = { anchor: '(tabs)' };

type AuthRestoreFailure = Exclude<AuthSessionRestoreResult, 'authenticated' | 'unauthenticated'>;
type AuthBootstrapState = 'loading' | 'ready' | AuthRestoreFailure;

const AUTH_ERROR_COPY: Record<AuthRestoreFailure, { title: string; body: string }> = {
  'network-unavailable': {
    title: '인터넷 연결을 확인해 주세요',
    body: '네트워크 연결로 로그인 상태를 확인하지 못했어요.',
  },
  'server-unavailable': {
    title: '로그인 서버에 연결할 수 없어요',
    body: '잠시 후 다시 시도해 주세요.',
  },
  'storage-unavailable': {
    title: '로그인 정보를 확인할 수 없어요',
    body: '기기의 로그인 정보에 접근하지 못했어요.',
  },
};

export default function ProtectedLayout() {
  const [authState, setAuthState] = useState<AuthBootstrapState>('loading');
  const [authRetryKey, setAuthRetryKey] = useState(0);
  // 로그인이 확인되면 푸시 토큰을 등록하고, 알림을 눌렀을 때 그 화면을 열어요
  usePushNotifications(authState === 'ready');

  useEffect(() => {
    // 캐시는 여기서 비우지 않아요. 아직 화면에 남아 있는 useMyProfile 등이
    // 빈 캐시를 보고 토큰 없이 다시 요청할 수 있어서, 다음 로그인 직후(finishLogin)에 비워요
    // 이 화면이 사라질 때는 자기 것만 빼요 (위에 쌓인 다른 화면의 처리는 그대로 둬요)
    return addAuthExpiredHandler(() => {
      // 로그인이 풀리면 이전 사람의 알림 수를 앱 아이콘에 남기지 않아요
      void setAppIconBadge(0);
      router.replace('/onboarding');
    });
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

      setAuthState(result === 'authenticated' ? 'ready' : result);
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

  const authErrorCopy =
    authState === 'loading' || authState === 'ready' ? null : AUTH_ERROR_COPY[authState];

  if (authState !== 'ready') {
    return (
      <View style={styles.authLoading}>
        {authState === 'loading' ? (
          <View accessibilityRole="progressbar" accessibilityLabel="로그인 상태 확인 중">
            <ActivityIndicator color={color.brand} />
          </View>
        ) : (
          <View style={styles.authError} accessibilityRole="alert">
            <Text style={styles.authErrorTitle}>{authErrorCopy?.title}</Text>
            <Text style={styles.authErrorBody}>{authErrorCopy?.body}</Text>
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
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen
          name="profile-edit"
          options={{
            presentation: 'fullScreenModal',
            animation: 'slide_from_bottom',
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="team/[id]/edit"
          options={{
            presentation: 'fullScreenModal',
            animation: 'slide_from_bottom',
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="portfolio/new"
          options={{
            presentation: 'fullScreenModal',
            animation: 'slide_from_bottom',
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="portfolio/modify/[id]"
          options={{
            presentation: 'fullScreenModal',
            animation: 'slide_from_bottom',
            gestureEnabled: false,
          }}
        />
      </Stack>
      {/* 앱을 보는 중에 온 푸시를 화면 위에 카드로 띄워요 */}
      <InAppNotificationHost />
      <AppIconBadge />
      <VerifyRequiredHost />
    </>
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
