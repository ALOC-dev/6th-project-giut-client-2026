import type { ComponentType } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

type IconProps = { size?: number; color?: string; weight?: 'regular' | 'bold' };

// 표 안의 아이콘 버튼 (수정, 삭제). 글자가 없어서 label은 화면 읽기에, tooltip은 마우스를 올렸을 때 써요
// (react-native-web은 title 속성을 버려서 브라우저 기본 툴팁을 쓸 수 없어요. 그래서 말풍선을 직접 그려요)
// danger: 올렸을 때 빨간색으로 바뀌어요 (삭제)
export function AdminIconButton({
  icon: Icon,
  label,
  tooltip,
  onPress,
  tone = 'default',
  disabled,
}: {
  icon: ComponentType<IconProps>;
  label: string;
  tooltip: string;
  onPress: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
}) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      disabled={disabled}
      style={({ hovered }) => [
        styles.base,
        hovered && !disabled && (tone === 'danger' ? styles.dangerHover : styles.hover),
        disabled && styles.disabled,
      ]}
    >
      {({ hovered }) => (
        <>
          <Icon
            size={18}
            weight="bold"
            color={
              hovered && !disabled
                ? tone === 'danger'
                  ? color.dangerStrong
                  : color.ink
                : color.textMuted
            }
          />
          {hovered && !disabled ? (
            <View style={styles.tooltip} pointerEvents="none" aria-hidden>
              <Text variant="caption" color="surface" numberOfLines={1} style={styles.tooltipText}>
                {tooltip}
              </Text>
            </View>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

const SIZE = 34;

const styles = StyleSheet.create({
  base: {
    width: SIZE,
    height: SIZE,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hover: { backgroundColor: color.surfaceMuted },
  dangerHover: { backgroundColor: color.dangerTint },
  disabled: { opacity: 0.4 },
  // 버튼 위에 뜨는 작은 말풍선
  tooltip: {
    position: 'absolute',
    bottom: SIZE + space[1],
    alignSelf: 'center',
    paddingHorizontal: space[2],
    paddingVertical: space[1],
    borderRadius: radius.sm,
    backgroundColor: color.ink,
    zIndex: 10,
  },
  tooltipText: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
});
