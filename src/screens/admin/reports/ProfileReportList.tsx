import { Pressable, StyleSheet, View } from 'react-native';

import { useProfileReportCount, type ProfileReportStatus } from '@/api/admin';
import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import { PROFILE_REPORT_TABS, type ProfileReportRow } from './profileReportModel';

export function ProfileReportTabs({
  value,
  onChange,
}: {
  value: ProfileReportStatus;
  onChange: (status: ProfileReportStatus) => void;
}) {
  return (
    <View style={styles.tabs} role="tablist" aria-label="처리 상태">
      {PROFILE_REPORT_TABS.map((tab) => (
        <TabButton
          key={tab.status}
          status={tab.status}
          label={tab.label}
          active={tab.status === value}
          onPress={() => onChange(tab.status)}
        />
      ))}
    </View>
  );
}

function TabButton({
  status,
  label,
  active,
  onPress,
}: {
  status: ProfileReportStatus;
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const count = useProfileReportCount(status);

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

export function ProfileReportTable({
  rows,
  selectedId,
  onSelect,
}: {
  rows: ProfileReportRow[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  return (
    <View role="table">
      <View style={[styles.row, styles.head]} role="row">
        <HeadCell style={styles.colId}>번호</HeadCell>
        <HeadCell style={styles.colUser}>신고된 프로필</HeadCell>
        <HeadCell style={styles.colReason}>사유</HeadCell>
        <HeadCell style={styles.colReporter}>신고한 사람</HeadCell>
        <HeadCell style={styles.colAt}>접수</HeadCell>
      </View>

      {rows.map((row) => {
        const selected = row.id === selectedId;
        return (
          <Pressable
            key={row.id}
            role="row"
            aria-selected={selected}
            onPress={() => onSelect(row.id)}
            style={({ hovered }) => [
              styles.row,
              styles.bodyRow,
              hovered && !selected && styles.rowHover,
              selected && styles.rowSelected,
            ]}
          >
            <Text variant="body" color="textMuted" style={styles.colId}>
              #{row.id}
            </Text>
            <Text variant="bodyStrong" style={styles.colUser} numberOfLines={1}>
              {row.reportedUser}
            </Text>
            <Text variant="body" color="textBody" style={styles.colReason} numberOfLines={1}>
              {row.reason}
            </Text>
            <Text variant="body" color="textSecondary" style={styles.colReporter} numberOfLines={1}>
              {row.reporter}
            </Text>
            <Text variant="caption" color="textSecondary" style={styles.colAt}>
              {row.createdAt}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function HeadCell({ children, style }: { children: string; style: object }) {
  return (
    <Text variant="caption" color="textMuted" style={[style, styles.headText]} role="columnheader">
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  tabs: {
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[5],
  },
  head: {
    height: 36,
    backgroundColor: color.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: color.lineSoft,
  },
  headText: { fontSize: 12, fontWeight: '600' },
  bodyRow: {
    minHeight: 56,
    paddingVertical: space[3],
    borderBottomWidth: 1,
    borderBottomColor: color.lineSoft,
    backgroundColor: color.surface,
  },
  rowHover: { backgroundColor: color.surfaceSubtle },
  rowSelected: { backgroundColor: color.brandSoft },
  colId: { width: 64 },
  colUser: { flex: 1.4, minWidth: 110 },
  colReason: { flex: 1.2, minWidth: 100 },
  colReporter: { flex: 0.9, minWidth: 100 },
  colAt: { flex: 1, minWidth: 90 },
});
