import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { color } from '@/theme';

export default function KakaoOAuthCallbackRoute() {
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
