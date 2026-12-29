import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { space } from '@/theme';

// 관리자 화면 맨 위 제목과 한 줄 설명 (오른쪽에 버튼을 둘 수 있어요)
export function AdminPageHeader({
  title,
  description,
  right,
}: {
  title: string;
  description: string;
  right?: ReactNode;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text variant="titleXl" role="heading" aria-level={1}>
          {title}
        </Text>
        <Text variant="body" color="textSecondary">
          {description}
        </Text>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: space[3],
  },
  text: { gap: space[1] },
});
