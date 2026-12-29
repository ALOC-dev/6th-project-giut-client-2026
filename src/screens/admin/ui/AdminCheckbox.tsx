import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { color, radius } from '@/theme';

// 표에서 여러 줄을 고르는 체크 칸. mixed: 일부만 골랐을 때 (머리줄 전체 선택)
export function AdminCheckbox({
  checked,
  label,
  onChange,
  disabled,
}: {
  checked: boolean | 'mixed';
  label: string;
  onChange: () => void;
  disabled?: boolean;
}) {
  const on = checked !== false;
  return (
    <Pressable
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onPress={onChange}
      disabled={disabled}
      hitSlop={8}
      style={({ hovered }) => [
        styles.box,
        on && styles.boxOn,
        hovered && !on && !disabled && styles.boxHover,
        disabled && styles.disabled,
      ]}
    >
      {checked === 'mixed' ? (
        <View style={styles.dash} />
      ) : checked ? (
        <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" aria-hidden>
          <Path
            d="M5 12.5l4.5 4.5L19 7.5"
            stroke={color.surface}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      ) : null}
    </Pressable>
  );
}

const SIZE = 18;

const styles = StyleSheet.create({
  box: {
    width: SIZE,
    height: SIZE,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: color.line,
    backgroundColor: color.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { borderColor: color.brand, backgroundColor: color.brand },
  boxHover: { borderColor: color.brandBorder },
  disabled: { opacity: 0.4 },
  dash: { width: 8, height: 2, borderRadius: 1, backgroundColor: color.surface },
});
