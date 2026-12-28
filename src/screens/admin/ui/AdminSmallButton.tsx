import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

// danger: 지우기처럼 되돌릴 수 없는 일 (빨간 테두리)
export type AdminSmallButtonVariant = 'outline' | 'muted' | 'danger';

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
        VARIANT_STYLE[variant].base,
        hovered && !disabled && VARIANT_STYLE[variant].hover,
        disabled && styles.disabled,
      ]}
    >
      <Text variant="caption" color={VARIANT_STYLE[variant].text} style={styles.label}>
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
  danger: { borderWidth: 1, borderColor: color.danger, backgroundColor: color.surface },
  dangerHover: { backgroundColor: color.dangerTint },
  disabled: { opacity: 0.4 },
  label: { fontWeight: '700' },
});

const VARIANT_STYLE = {
  outline: { base: styles.outline, hover: styles.outlineHover, text: 'brandStrong' },
  muted: { base: styles.muted, hover: styles.mutedHover, text: 'ink' },
  danger: { base: styles.danger, hover: styles.dangerHover, text: 'dangerStrong' },
} as const;
