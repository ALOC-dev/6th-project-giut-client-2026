import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { color, space } from '@/theme';

import { AdminSmallButton } from '../ui/AdminSmallButton';
import type { AdminContestRow, AdminContestStatusTone } from './adminContestModel';

const STATUS_COLOR: Record<AdminContestStatusTone, string> = {
  DRAFT: color.roleMktText,
  PUBLISHED: color.brandStrong,
  REJECTED: color.dangerStrong,
  ARCHIVED: color.textMuted,
  CLOSED: color.textMuted,
};

export function AdminContestTable({
  rows,
  onReview,
  onEdit,
  onArchive,
}: {
  rows: AdminContestRow[];
  onReview?: (id: number) => void;
  onEdit?: (id: number) => void;
  onArchive: (row: AdminContestRow) => void;
}) {
  return (
    <View role="table">
      <View style={[styles.row, styles.head]} role="row">
        <HeadCell style={styles.colTitle}>공모전</HeadCell>
        <HeadCell style={styles.colActivity}>활동 유형</HeadCell>
        <HeadCell style={styles.colCategory}>분야</HeadCell>
        <HeadCell style={styles.colPeriod}>접수 기간</HeadCell>
        <HeadCell style={styles.colStatus}>게시 상태</HeadCell>
        <View style={styles.colActions} />
      </View>

      {rows.map((row) => (
        <View key={row.id} style={[styles.row, styles.bodyRow]} role="row">
          <View style={styles.colTitle}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {row.title}
            </Text>
            <Text variant="caption" color="textMuted" numberOfLines={1}>
              {row.subtitle}
            </Text>
          </View>
          <Text variant="body" color="textBody" style={styles.colActivity} numberOfLines={1}>
            {row.activityLabel}
          </Text>
          <Text variant="body" color="textBody" style={styles.colCategory} numberOfLines={1}>
            {row.categoryLabel}
          </Text>
          <View style={styles.colPeriod}>
            <Text variant="caption" color="textBody">
              {row.period}
            </Text>
            {row.dday ? (
              <Text
                variant="caption"
                color={row.dday === '마감' ? 'textMuted' : 'brandStrong'}
                style={styles.dday}
              >
                {row.dday}
              </Text>
            ) : null}
          </View>
          <Text
            variant="caption"
            style={[styles.colStatus, styles.status]}
            color={STATUS_COLOR[row.statusTone]}
          >
            {row.statusLabel}
          </Text>
          <View style={[styles.colActions, styles.actions]}>
            {onReview && row.actions.includes('review') ? (
              <AdminSmallButton
                label="검토하기"
                variant="outline"
                onPress={() => onReview(row.id)}
              />
            ) : null}
            {onEdit && row.actions.includes('edit') ? (
              <AdminSmallButton label="수정" onPress={() => onEdit(row.id)} />
            ) : null}
            {row.actions.includes('archive') ? (
              <AdminSmallButton label="삭제" onPress={() => onArchive(row)} />
            ) : null}
          </View>
        </View>
      ))}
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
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
    minHeight: 65,
    paddingVertical: space[2.5],
    borderBottomWidth: 1,
    borderBottomColor: color.lineSoft,
  },
  colTitle: { flex: 1, minWidth: 200, gap: space[0.5] },
  colActivity: { width: 100 },
  colCategory: { width: 140 },
  colPeriod: { width: 160 },
  colStatus: { width: 80 },
  colActions: { width: 150 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space[1.5] },
  dday: { fontWeight: '700' },
  status: { fontWeight: '700' },
});
