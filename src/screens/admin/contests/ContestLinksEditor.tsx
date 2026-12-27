import { Linking, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { CompetitionUrlType } from '@/api/admin';
import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import { AdminInput } from '../ui/AdminInput';
import { AdminSelect } from '../ui/AdminSelect';
import {
  emptyContestLink,
  LINK_TYPE_LABEL,
  MAX_CONTEST_LINKS,
  type ContestFormLink,
} from './contestForm';

const LINK_TYPE_OPTIONS = (Object.keys(LINK_TYPE_LABEL) as CompetitionUrlType[]).map((value) => ({
  value,
  label: LINK_TYPE_LABEL[value],
}));

export function ContestLinksEditor({
  links,
  onChange,
  invalid,
}: {
  links: ContestFormLink[];
  onChange: (links: ContestFormLink[]) => void;
  invalid: boolean;
}) {
  const update = (key: string, patch: Partial<ContestFormLink>) =>
    onChange(links.map((link) => (link.key === key ? { ...link, ...patch } : link)));

  // 대표는 하나만: 고른 링크만 대표로 두고 나머지는 풀어요
  const makePrimary = (key: string) =>
    onChange(links.map((link) => ({ ...link, primary: link.key === key })));

  // 대표 링크를 지우면 남은 첫 링크를 대표로 옮겨요
  const remove = (key: string) => {
    const removed = links.find((link) => link.key === key);
    const rest = links.filter((link) => link.key !== key);
    if (removed?.primary && rest.length > 0) rest[0] = { ...rest[0], primary: true };
    onChange(rest);
  };

  const add = () => onChange([...links, emptyContestLink(links.length === 0)]);

  return (
    <View style={styles.list}>
      {links.map((link) => (
        <View key={link.key} style={styles.item}>
          <View style={styles.itemHead}>
            <AdminSelect
              label="링크 종류"
              value={link.type}
              options={LINK_TYPE_OPTIONS}
              placeholder={null}
              width={136}
              onChange={(type) => {
                if (type) update(link.key, { type });
              }}
            />
            <View style={styles.spacer} />
            <Pressable
              role="button"
              aria-pressed={link.primary}
              onPress={() => makePrimary(link.key)}
              style={[styles.chip, link.primary && styles.chipActive]}
            >
              <Text
                variant="caption"
                color={link.primary ? 'brandStrong' : 'textMuted'}
                style={styles.chipText}
              >
                대표
              </Text>
            </Pressable>
            <Pressable
              role="link"
              disabled={!link.url.trim()}
              onPress={() => void Linking.openURL(link.url.trim())}
              style={styles.open}
            >
              <Text
                variant="caption"
                color={link.url.trim() ? 'brandStrong' : 'textDisabled'}
                style={styles.chipText}
              >
                열기
              </Text>
            </Pressable>
            <Pressable
              role="button"
              aria-label="링크 지우기"
              onPress={() => remove(link.key)}
              style={styles.remove}
            >
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" aria-hidden>
                <Path
                  d="M6 6l12 12M18 6 6 18"
                  stroke={color.textSecondary}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              </Svg>
            </Pressable>
          </View>
          <AdminInput
            value={link.url}
            onChangeText={(url) => update(link.key, { url })}
            placeholder="https://"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect={false}
            invalid={invalid && !link.url.trim()}
            accessibilityLabel={`${LINK_TYPE_LABEL[link.type]} 주소`}
          />
        </View>
      ))}

      {links.length < MAX_CONTEST_LINKS ? (
        <Pressable role="button" onPress={add} style={styles.add}>
          <Text variant="caption" color="brandStrong" style={styles.chipText}>
            + 링크 더하기
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space[2.5] },
  item: {
    gap: space[2.5],
    padding: space[2.5],
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.md,
  },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: space[1.5] },
  spacer: { flex: 1 },
  chip: {
    height: 34,
    paddingHorizontal: space[2.5],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { borderColor: color.brand, backgroundColor: color.brandSoft },
  chipText: { fontWeight: '700' },
  open: { height: 34, paddingHorizontal: space[2.5], justifyContent: 'center' },
  remove: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  add: { alignSelf: 'flex-start', paddingVertical: space[1] },
});
