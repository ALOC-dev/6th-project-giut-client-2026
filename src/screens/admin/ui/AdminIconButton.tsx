import type { ComponentType } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { color, radius } from '@/theme';

type IconProps = { size?: number; color?: string; weight?: 'regular' | 'bold' };

// 표 안의 아이콘 버튼 (수정, 삭제). 글자가 없어서 label은 화면 읽기와 마우스 툴팁에 써요
// danger: 올렸을 때 빨간색으로 바뀌어요 (삭제)
export function AdminIconButton({
  icon: Icon,
  label,
  onPress,
  tone = 'default',
  disabled,
}: {
  icon: ComponentType<IconProps>;
  label: string;
  onPress: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
}) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      // 웹에서 마우스를 올리면 무슨 버튼인지 보여줘요
      {...({ title: label } as object)}
      onPress={onPress}
      disabled={disabled}
      style={({ hovered }) => [
        styles.base,
        hovered && !disabled && (tone === 'danger' ? styles.dangerHover : styles.hover),
        disabled && styles.disabled,
      ]}
    >
      {({ hovered }) => (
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
});
