import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Text } from '@/components/ui';
import { color, space } from '@/theme';

// 초대 링크를 쓸 수 없을 때 (만료, 인증 필요, 잘못된 링크 등)
export function TeamInviteUnavailableView({
  title,
  body,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: {
  title: string;
  body: string;
  actionLabel: string;
  onAction: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + space[4] }]}
    >
      <View style={styles.body}>
        <Text variant="titleLg" style={styles.center}>
          {title}
        </Text>
        <Text variant="body" color="textBody" style={styles.center}>
          {body}
        </Text>
      </View>
      <View style={styles.footer}>
        <Button label={actionLabel} onPress={onAction} />
        {secondaryLabel && onSecondary ? (
          <Button label={secondaryLabel} variant="link" onPress={onSecondary} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: space[5], backgroundColor: color.surface },
  body: { flex: 1, justifyContent: 'center', gap: space[2] },
  center: { textAlign: 'center' },
  footer: { gap: space[2] },
});
