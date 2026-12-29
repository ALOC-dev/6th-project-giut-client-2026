import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { space } from '@/theme';

// 폼 항목: 이름 + 입력칸 + 오류 문구. required면 이름 옆에 빨간 *를 붙여요
export function AdminField({
  label,
  required = false,
  right,
  error,
  children,
  style,
}: {
  label: string;
  required?: boolean;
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
          {required ? <RequiredMark /> : null}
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

// 꼭 채워야 하는 항목 표시. 화면 읽기에는 '필수'로 읽혀요
export function RequiredMark() {
  return (
    <Text color="danger" style={styles.required} aria-label="필수">
      {' *'}
    </Text>
  );
}

const styles = StyleSheet.create({
  required: { fontWeight: '700' },
  field: { gap: space[1.5] },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontWeight: '700' },
});
