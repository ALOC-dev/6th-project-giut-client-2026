import { Pressable, StyleSheet, View } from 'react-native';

import { useAdminCompetitionCount } from '@/api/admin';
import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import { ADMIN_CONTEST_TABS, toTabFilter, type AdminContestTab } from './adminContestModel';

export function AdminContestTabs({
  value,
  onChange,
}: {
  value: AdminContestTab;
  onChange: (tab: AdminContestTab) => void;
}) {
  return (
    <View style={styles.row} role="tablist">
      {ADMIN_CONTEST_TABS.map((tab) => (
        <TabButton
          key={tab.key}
          tab={tab.key}
          label={tab.label}
          active={tab.key === value}
          onPress={() => onChange(tab.key)}
        />
      ))}
    </View>
  );
}

function TabButton({
  tab,
  label,
  active,
  onPress,
}: {
  tab: AdminContestTab;
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const count = useAdminCompetitionCount(toTabFilter(tab));

  return (
    <Pressable
      role="tab"
      aria-selected={active}
      onPress={onPress}
      style={[styles.tab, active && styles.tabActive]}
    >
      <Text variant="label" color={active ? 'ink' : 'textMuted'} style={!active && styles.inactive}>
        {label}
      </Text>
      {count.data !== undefined ? (
        <View style={[styles.badge, active && styles.badgeActive]}>
          <Text style={styles.badgeText} color={active ? 'surface' : 'textMuted'}>
            {count.data}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: space[6],
    paddingHorizontal: space[5],
    borderBottomWidth: 1,
    borderBottomColor: color.lineSoft,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1.5],
    height: 50,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },
  tabActive: { borderBottomColor: color.ink },
  inactive: { fontWeight: '600' },
  badge: {
    minWidth: 22,
    paddingHorizontal: space[1.5],
    paddingVertical: 1,
    borderRadius: radius.full,
    alignItems: 'center',
    backgroundColor: color.surfaceMuted,
  },
  badgeActive: { backgroundColor: color.ink },
  badgeText: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
});
