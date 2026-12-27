import { LinkIcon, PlusIcon, XIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Press, Text } from '@/components/ui';
import { color, radius, space, text } from '@/theme';

import { isValidLink, MAX_LINKS } from './portfolioForm';

type LinksFieldProps = {
  links: string[]; // 입력칸마다 하나
  onChange: (index: number, value: string) => void;
  onRemove: (index: number) => void;
  onAdd: () => void;
};

// 링크 입력칸 목록과 링크 추가 버튼
// 주소 모양이 아니면 칸을 벗어났을 때 빨간 안내가 보여요 (적는 중에는 보이지 않아요)
export function LinksField({ links, onChange, onRemove, onAdd }: LinksFieldProps) {
  const full = links.length >= MAX_LINKS;

  return (
    <View style={S.wrap}>
      {links.map((link, index) => (
        // 칸을 빼면 뒤 칸이 앞으로 당겨져요. 순서가 곧 칸이라 index를 key로 써요
        <LinkInput
          key={index}
          index={index}
          value={link}
          onChangeText={(value) => onChange(index, value)}
          onRemove={() => onRemove(index)}
        />
      ))}

      <Press
        onPress={onAdd}
        disabled={full}
        accessibilityRole="button"
        accessibilityLabel="링크 추가"
        accessibilityState={{ disabled: full }}
        hitSlop={space[2]}
        style={S.add}
      >
        <PlusIcon size={14} color={full ? color.textDisabled : color.brand} weight="bold" />
        <Text variant="caption" color={full ? 'textDisabled' : 'brand'}>
          링크 추가
        </Text>
      </Press>
    </View>
  );
}

type LinkInputProps = {
  index: number;
  value: string;
  onChangeText: (value: string) => void;
  onRemove: () => void;
};

function LinkInput({ index, value, onChangeText, onRemove }: LinkInputProps) {
  const [focused, setFocused] = useState(false);
  const invalid = !focused && !isValidLink(value);

  return (
    <View style={S.item}>
      <View style={[S.box, focused && S.boxFocused, invalid && S.boxInvalid]}>
        <LinkIcon size={18} color={color.textMuted} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="GitHub, 시연 영상, 발표 자료 주소"
          placeholderTextColor={color.textDisabled}
          selectionColor={color.brand}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
          maxLength={2048}
          accessibilityLabel={`링크 ${index + 1}`}
          style={S.input}
        />
        <Press
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={`링크 ${index + 1} 지우기`}
          hitSlop={space[2.5]}
        >
          <XIcon size={16} color={color.textMuted} />
        </Press>
      </View>
      {invalid && (
        <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
          http:// 또는 https://로 시작하는 주소를 적어 주세요
        </Text>
      )}
    </View>
  );
}

const S = StyleSheet.create({
  wrap: {
    gap: space[2.5],
  },
  item: {
    gap: space[1.5],
  },
  box: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2.5],
    paddingHorizontal: space[4],
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    backgroundColor: color.surface,
  },
  boxFocused: {
    borderColor: color.brand,
  },
  boxInvalid: {
    borderColor: color.danger,
  },
  input: {
    flex: 1,
    fontSize: text.body.fontSize,
    fontWeight: text.body.fontWeight,
    padding: 0,
    color: color.ink,
  },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space[1],
    paddingVertical: space[1],
  },
});
