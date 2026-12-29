import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { color, radius, space } from '@/theme';

export function AdminSearchField({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.box, focused && styles.focused]}>
      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" aria-hidden>
        <Circle cx={11} cy={11} r={7} stroke={color.textMuted} strokeWidth={2} />
        <Path d="m20 20-3.5-3.5" stroke={color.textMuted} strokeWidth={2} strokeLinecap="round" />
      </Svg>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={color.textFaint}
        accessibilityLabel={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    minWidth: 240,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[3],
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.md,
    backgroundColor: color.surface,
  },
  focused: { borderColor: color.brand, boxShadow: '0 0 0 4px rgba(47,91,255,0.12)' },
  input: { flex: 1, height: '100%', fontSize: 14, color: color.ink, outlineWidth: 0 },
});
