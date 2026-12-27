import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import type { IngestionFailureRow } from './ingestionFailureModel';

export function IngestionFailureTable({ rows }: { rows: IngestionFailureRow[] }) {
  // 원본을 펼친 행. 여러 개를 함께 펼칠 수 있어요
  const [openIds, setOpenIds] = useState<ReadonlySet<number>>(() => new Set());

  const toggle = (id: number) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <View role="table">
      <View style={[styles.row, styles.head]} role="row">
        <HeadCell style={styles.colAt}>받은 시각</HeadCell>
        <HeadCell style={styles.colBatch}>배치 · 순번</HeadCell>
        <HeadCell style={styles.colTitle}>제목</HeadCell>
        <HeadCell style={styles.colType}>유형</HeadCell>
        <HeadCell style={styles.colMessage}>오류</HeadCell>
        <View style={styles.colToggle} />
      </View>

      {rows.map((row) => {
        const open = openIds.has(row.id);
        return (
          <View key={row.id} style={styles.item}>
            <View style={[styles.row, styles.bodyRow]} role="row">
              <Text variant="caption" color="textBody" style={styles.colAt}>
                {row.receivedAt}
              </Text>
              <Text variant="caption" color="textSecondary" style={styles.colBatch}>
                {row.batch}
              </Text>
              <View style={styles.colTitle}>
                <Text
                  variant="bodyStrong"
                  color={row.titleMissing ? 'textMuted' : 'ink'}
                  numberOfLines={1}
                >
                  {row.title}
                </Text>
                {row.url && row.urlLabel ? (
                  <Text
                    role="link"
                    variant="caption"
                    color="brand"
                    numberOfLines={1}
                    style={styles.link}
                    onPress={() => void Linking.openURL(row.url as string)}
                  >
                    {row.urlLabel}
                  </Text>
                ) : null}
              </View>
              <Text
                variant="caption"
                style={[styles.colType, styles.type, { color: row.typeColor }]}
                numberOfLines={1}
              >
                {row.typeLabel}
              </Text>
              <Text variant="caption" color="textBody" style={styles.colMessage}>
                {row.message}
              </Text>
              <View style={styles.colToggle}>
                <Pressable
                  role="button"
                  aria-label={open ? '받은 원본 접기' : '받은 원본 보기'}
                  aria-expanded={open}
                  onPress={() => toggle(row.id)}
                  style={({ hovered }) => [
                    styles.toggle,
                    open && styles.toggleOpen,
                    hovered && !open && styles.toggleHover,
                  ]}
                >
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" aria-hidden>
                    <Path
                      d="m8 7-5 5 5 5M16 7l5 5-5 5"
                      stroke={open ? color.brandStrong : color.textSecondary}
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </Pressable>
              </View>
            </View>
            {open ? (
              <View style={styles.raw}>
                <Text selectable style={styles.rawText}>
                  {row.raw}
                </Text>
              </View>
            ) : null}
          </View>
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
  item: { borderBottomWidth: 1, borderBottomColor: color.lineSoft },
  bodyRow: { minHeight: 60, paddingVertical: space[3] },
  colAt: { width: 100 },
  colBatch: { width: 150 },
  colTitle: { flex: 1.6, minWidth: 180, gap: space[0.5] },
  colType: { width: 100 },
  colMessage: { flex: 1.8, minWidth: 200 },
  colToggle: { width: 36, alignItems: 'flex-end' },
  link: { fontSize: 12, textDecorationLine: 'underline' },
  type: { fontWeight: '700' },
  toggle: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.surfaceMuted,
  },
  toggleHover: { backgroundColor: color.lineSoft },
  toggleOpen: { backgroundColor: color.brandTint },
  raw: {
    marginHorizontal: space[5],
    marginBottom: space[3.5],
    paddingHorizontal: space[3.5],
    paddingVertical: space[3],
    borderRadius: radius.md,
    backgroundColor: color.surfaceMuted,
  },
  rawText: {
    fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
    fontSize: 12,
    lineHeight: 18,
    color: color.textBody,
  },
});
