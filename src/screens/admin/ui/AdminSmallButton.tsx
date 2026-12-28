import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

export type AdminSmallButtonVariant = 'outline' | 'muted';

// 표 안의 작은 버튼 (검토하기, 수정, 삭제 등)
export function AdminSmallButton({
  label,
  variant = 'muted',
  onPress,
  disabled,
}: {
  label: string;
  variant?: AdminSmallButtonVariant;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      disabled={disabled}
      style={({ hovered }) => [
        styles.base,
        variant === 'outline' ? styles.outline : styles.muted,
        hovered && !disabled && (variant === 'outline' ? styles.outlineHover : styles.mutedHover),
        disabled && styles.disabled,
      ]}
    >
      <Text
        variant="caption"
        color={variant === 'outline' ? 'brandStrong' : 'ink'}
        style={styles.label}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 34,
    paddingHorizontal: space[3],
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outline: { borderWidth: 1, borderColor: color.brand, backgroundColor: color.surface },
  outlineHover: { backgroundColor: color.brandSoft },
  muted: { backgroundColor: color.surfaceMuted },
  mutedHover: { backgroundColor: color.lineSoft },
  disabled: { opacity: 0.4 },
  label: { fontWeight: '700' },
});
