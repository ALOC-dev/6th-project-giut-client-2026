import { PencilSimpleIcon, TrashIcon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { color, space } from '@/theme';

import { AdminCheckbox } from '../ui/AdminCheckbox';
import { AdminIconButton } from '../ui/AdminIconButton';
import { AdminSmallButton } from '../ui/AdminSmallButton';
import {
  canSelectRow,
  type AdminContestRow,
  type AdminContestStatusTone,
} from './adminContestModel';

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
  selectedIds,
  onToggle,
  onToggleAll,
}: {
  rows: AdminContestRow[];
  onReview?: (id: number) => void;
  onEdit?: (id: number) => void;
  onArchive: (row: AdminContestRow) => void;
  selectedIds: ReadonlySet<number>;
  onToggle: (id: number) => void;
  onToggleAll: () => void;
}) {
  // 지울 수 있는 줄만 고를 수 있어요. 고를 줄이 하나도 없으면 (삭제됨 탭 등) 체크 칸을 숨겨요
  const selectableCount = rows.filter(canSelectRow).length;
  const selectable = selectableCount > 0;
  const allChecked =
    selectedIds.size === 0 ? false : selectedIds.size >= selectableCount ? true : 'mixed';

  return (
    <View role="table">
      <View style={[styles.row, styles.head]} role="row">
        {selectable ? (
          <View style={styles.colCheck}>
            <AdminCheckbox
              checked={allChecked}
              label="이 페이지의 공모전 모두 고르기"
              onChange={onToggleAll}
            />
          </View>
        ) : null}
        <HeadCell style={styles.colTitle}>공모전</HeadCell>
        <HeadCell style={styles.colActivity}>활동 유형</HeadCell>
        <HeadCell style={styles.colCategory}>분야</HeadCell>
        <HeadCell style={styles.colPeriod}>접수 기간</HeadCell>
        <HeadCell style={styles.colStatus}>게시 상태</HeadCell>
        <View style={styles.colActions} />
      </View>

      {rows.map((row) => (
        <View
          key={row.id}
          style={[styles.row, styles.bodyRow, selectedIds.has(row.id) && styles.selectedRow]}
          role="row"
        >
          {selectable ? (
            <View style={styles.colCheck}>
              {canSelectRow(row) ? (
                <AdminCheckbox
                  checked={selectedIds.has(row.id)}
                  label={`${row.title} 고르기`}
                  onChange={() => onToggle(row.id)}
                />
              ) : null}
            </View>
          ) : null}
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
              <AdminIconButton
                icon={PencilSimpleIcon}
                label={`${row.title} 수정`}
                tooltip="수정"
                onPress={() => onEdit(row.id)}
              />
            ) : null}
            {row.actions.includes('archive') ? (
              <AdminIconButton
                icon={TrashIcon}
                label={`${row.title} 삭제`}
                tooltip="삭제"
                tone="danger"
                onPress={() => onArchive(row)}
              />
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
  selectedRow: { backgroundColor: color.brandSoft },
  colCheck: { width: 18, alignItems: 'center' },
  colTitle: { flex: 1, minWidth: 200, gap: space[0.5] },
  colActivity: { width: 100 },
  colCategory: { width: 140 },
  colPeriod: { width: 160 },
  colStatus: { width: 80 },
  colActions: { width: 160 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: space[1],
  },
  dday: { fontWeight: '700' },
  status: { fontWeight: '700' },
});
