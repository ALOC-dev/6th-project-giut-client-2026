import { router, useCanGoBack } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { color } from '@/theme';

export default function KakaoOAuthCallbackRoute() {
  const canGoBack = useCanGoBack();

  // 카카오에서 돌아오면 이 화면이 로그인을 시작한 화면(온보딩, 프로필 공유, 팀 초대, 설정) 위에 쌓여요
  // 로그인은 아래 화면이 이어서 처리해요. 이 화면이 남으면 스피너가 결과를 계속 가려서 바로 닫아요
  // 막 열렸을 때 router.canGoBack()은 아직 이전 화면 기준이라 false예요. 그래서 훅으로 기다려요
  useEffect(() => {
    if (canGoBack) router.back();
  }, [canGoBack]);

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
