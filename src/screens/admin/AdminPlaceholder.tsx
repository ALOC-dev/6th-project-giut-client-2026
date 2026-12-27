import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import { AdminPageHeader } from './AdminPageHeader';

// 아직 기능을 붙이지 않은 관리자 화면 자리
export function AdminPlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <>
      <AdminPageHeader title={title} description={description} />
      <View style={styles.box}>
        <Text variant="body" color="textMuted">
          준비 중인 화면이에요.
        </Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 240,
    padding: space[6],
    borderRadius: radius.lg,
    backgroundColor: color.surface,
  },
});
