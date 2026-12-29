import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

// page는 0부터 세요. 화면에는 1부터 보여줘요
export function AdminPagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  const total = Math.max(1, totalPages);
  const canPrev = page > 0;
  const canNext = page + 1 < total;

  return (
    <View style={styles.row}>
      <PageButton direction="prev" disabled={!canPrev} onPress={() => onChange(page - 1)} />
      <Text variant="label" style={styles.text}>
        {page + 1} / {total}
      </Text>
      <PageButton direction="next" disabled={!canNext} onPress={() => onChange(page + 1)} />
    </View>
  );
}

function PageButton({
  direction,
  disabled,
  onPress,
}: {
  direction: 'prev' | 'next';
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      role="button"
      aria-label={direction === 'prev' ? '이전 페이지' : '다음 페이지'}
      disabled={disabled}
      onPress={onPress}
      style={({ hovered }) => [
        styles.button,
        hovered && !disabled && styles.buttonHover,
        disabled && styles.disabled,
      ]}
    >
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" aria-hidden>
        <Path
          d={direction === 'prev' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'}
          stroke={color.ink}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[4],
    paddingVertical: space[3.5],
  },
  text: { minWidth: 48, textAlign: 'center' },
  button: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.surface,
  },
  buttonHover: { backgroundColor: color.surfaceSubtle },
  disabled: { opacity: 0.4 },
});
