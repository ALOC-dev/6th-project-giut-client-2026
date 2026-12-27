import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { space } from '@/theme';

// 폼 항목: 이름 + 입력칸 + 오류 문구
export function AdminField({
  label,
  right,
  error,
  children,
  style,
}: {
  label: string;
  right?: string;
  error?: string;
  children: ReactNode;
  style?: object;
}) {
  return (
    <View style={[styles.field, style]}>
      <View style={styles.labelRow}>
        <Text variant="caption" color="ink" style={styles.label}>
          {label}
        </Text>
        {right ? (
          <Text variant="caption" color="textMuted">
            {right}
          </Text>
        ) : null}
      </View>
      {children}
      {error ? (
        <Text variant="caption" color="danger" role="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space[1.5] },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontWeight: '700' },
});
