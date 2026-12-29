import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  INGESTION_FAILURE_PAGE_SIZE,
  useIngestionFailures,
  useIngestionFailureSummary,
} from '@/api/admin';
import { getApiErrorMessage } from '@/api/errors';
import { ErrorView, LoadingView, Text } from '@/components/ui';
import { color, radius, shadow, space } from '@/theme';

import { AdminPageHeader } from '../AdminPageHeader';
import { AdminPagination } from '../ui/AdminPagination';
import { IngestionFailureTable } from './IngestionFailureTable';
import {
  getRangeStart,
  INGESTION_FAILURE_TYPES,
  INGESTION_RANGES,
  toIngestionFailureRow,
  type IngestionFailureFilter,
  type IngestionRange,
} from './ingestionFailureModel';

export function AdminIngestionFailuresScreen() {
  const [range, setRange] = useState<IngestionRange>(7);
  const [filter, setFilter] = useState<IngestionFailureFilter>('ALL');
  const [page, setPage] = useState(0);
  // 화면을 연 시각 기준으로 기간을 계산해요. 값이 바뀌지 않아야 같은 요청으로 묶여요
  const [now] = useState(() => new Date());
  const from = useMemo(() => getRangeStart(range, now), [range, now]);

  const summary = useIngestionFailureSummary({ from });
  const list = useIngestionFailures({
    from,
    failureType: filter === 'ALL' ? undefined : filter,
    page,
    size: INGESTION_FAILURE_PAGE_SIZE,
  });

  const rows = useMemo(() => list.data?.failures.map(toIngestionFailureRow) ?? [], [list.data]);

  const cards: { key: IngestionFailureFilter; label: string; count: number | undefined }[] = [
    { key: 'ALL', label: '전체', count: summary.data?.total },
    ...INGESTION_FAILURE_TYPES.map((item) => ({
      key: item.type,
      label: item.label,
      count: summary.data ? (summary.data.byType[item.type] ?? 0) : undefined,
    })),
  ];

  const changeRange = (next: IngestionRange) => {
    setRange(next);
    setPage(0);
  };
  const changeFilter = (next: IngestionFailureFilter) => {
    setFilter(next);
    setPage(0);
  };

  return (
    <>
      <AdminPageHeader
        title="수집 실패"
        description="AI 일괄 수집에서 끝내 들어오지 못한 공모전이에요."
        right={<RangeControl value={range} onChange={changeRange} />}
      />

      <View style={styles.cards} role="tablist" aria-label="실패 유형">
        {cards.map((card) => {
          const active = card.key === filter;
          return (
            <Pressable
              key={card.key}
              role="tab"
              aria-selected={active}
              onPress={() => changeFilter(card.key)}
              style={({ hovered }) => [
                styles.summaryCard,
                hovered && !active && styles.summaryCardHover,
                active && styles.summaryCardActive,
              ]}
            >
              <Text variant="caption" color="textSecondary">
                {card.label}
              </Text>
              <Text variant="titleXl" style={styles.count}>
                {card.count ?? '–'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.card}>
        {list.isPending ? (
          <LoadingView variant="section" accessibilityLabel="수집 실패 기록을 불러오는 중" />
        ) : list.isError ? (
          <ErrorView
            variant="section"
            title="수집 실패 기록을 불러오지 못했어요"
            body={getApiErrorMessage(list.error) ?? '잠시 후 다시 시도해주세요.'}
            onRetry={() => void list.refetch()}
          />
        ) : rows.length === 0 ? (
          <View style={styles.empty}>
            <Text variant="body" color="textMuted">
              이 기간에 수집에 실패한 공모전이 없어요.
            </Text>
          </View>
        ) : (
          <View style={list.isPlaceholderData && styles.stale}>
            <IngestionFailureTable rows={rows} />
            <AdminPagination page={page} totalPages={list.data.totalPages} onChange={setPage} />
          </View>
        )}
      </View>
    </>
  );
}

function RangeControl({
  value,
  onChange,
}: {
  value: IngestionRange;
  onChange: (range: IngestionRange) => void;
}) {
  return (
    <View style={styles.range} role="group" aria-label="기간">
      {INGESTION_RANGES.map((item) => {
        const active = item.value === value;
        return (
          <Pressable
            key={item.value}
            role="button"
            aria-pressed={active}
            onPress={() => onChange(item.value)}
            style={[styles.rangeButton, active && styles.rangeButtonActive]}
          >
            <Text variant="caption" color={active ? 'ink' : 'textMuted'} style={styles.rangeText}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  range: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: radius.md,
    backgroundColor: color.lineSoft,
  },
  rangeButton: {
    height: 34,
    paddingHorizontal: space[3.5],
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rangeButtonActive: { backgroundColor: color.surface, ...shadow.card },
  rangeText: { fontWeight: '700' },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2.5] },
  summaryCard: {
    flex: 1,
    minWidth: 130,
    gap: space[1.5],
    paddingHorizontal: space[4],
    paddingVertical: space[3.5],
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: color.surface,
  },
  summaryCardHover: { borderColor: color.line },
  summaryCardActive: { borderColor: color.brand },
  count: { fontSize: 24, lineHeight: 28 },
  card: {
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    overflow: 'hidden',
    ...shadow.card,
  },
  empty: { alignItems: 'center', justifyContent: 'center', minHeight: 200 },
  stale: { opacity: 0.6 },
});
