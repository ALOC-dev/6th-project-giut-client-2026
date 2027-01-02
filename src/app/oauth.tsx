import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { isLinkSigningIn } from '@/screens/account-link/pendingAccount';
import { color } from '@/theme';

export default function KakaoOAuthCallbackRoute() {
  // 온보딩 로그인은 끝나면 쌓인 화면을 모두 닫아요. 설정에서 연결할 때는 설정 화면이 남아야 해서 이 화면만 닫아요
  useEffect(() => {
    if (isLinkSigningIn() && router.canGoBack()) router.back();
  }, []);

  return (
    <View style={styles.container} accessibilityLabel="카카오 로그인 처리 중">
      <ActivityIndicator color={color.brand} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.surface,
  },
});
