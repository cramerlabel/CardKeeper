import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { laneColor } from '@/features/cribbageBoard/laneColors';
import { useTextScale } from '@/features/scoreboard/useTextScale';
import { colors as baseColors, spacing, typography, useTheme } from '@/theme';

import type { SummaryRow } from './summary';

const SKUNK_WORDS = { none: '', skunk: ', skunked', doubleSkunk: ', double skunked' } as const;

/** "Alice: 121 points, winner." / "Bob: 90 points, skunked." */
export function describeRow(row: SummaryRow): string {
  return `${row.name}: ${row.points} points${row.winner ? ', winner' : ''}${SKUNK_WORDS[row.skunk]}.`;
}

interface ResultsTableProps {
  rows: readonly SummaryRow[];
  dense?: boolean;
}

/** Final points per player, best first, with the skunk label under the name. */
export function ResultsTable({ rows, dense = false }: ResultsTableProps) {
  const { styles } = useTheme(baseStyles);
  const scale = useTextScale();
  const nameSize = dense ? 15 : scale(typography.bodyStrong.fontSize + 1);
  const pointsSize = dense ? 22 : scale(typography.heading.fontSize + 6);

  return (
    <Card style={[styles.card, dense && styles.cardDense]}>
      {rows.map((row, index) => (
        <View
          key={row.player}
          accessible
          accessibilityLabel={describeRow(row)}
          style={[styles.row, dense && styles.rowDense, index > 0 && styles.rowDivider]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[styles.place, { fontSize: nameSize }]}
            importantForAccessibility="no"
          >
            {row.place}
          </Text>
          <View
            style={[styles.swatch, { backgroundColor: laneColor(row.player) }]}
            importantForAccessibility="no-hide-descendants"
          />
          <View style={[styles.who, dense && styles.whoDense]}>
            <Text
              maxFontSizeMultiplier={1.3}
              numberOfLines={1}
              style={[styles.name, dense && styles.nameDense, { fontSize: nameSize }]}
            >
              {row.name}
            </Text>
            {row.skunkLabel ? (
              <Text
                maxFontSizeMultiplier={1.3}
                style={[styles.skunk, { fontSize: scale(typography.caption.fontSize) }]}
              >
                {row.skunkLabel}
              </Text>
            ) : null}
          </View>
          <Text
            maxFontSizeMultiplier={1.3}
            style={[styles.points, { fontSize: pointsSize }, row.emphasis && styles.pointsEmphasis]}
          >
            {row.points}
          </Text>
        </View>
      ))}
    </Card>
  );
}

interface SkunkCalloutProps {
  notes: readonly string[];
  /** Short landscape phones: smaller text and no hint line. */
  dense?: boolean;
}

/** One line per skunked player; renders nothing when nobody was skunked. */
export function SkunkCallout({ notes, dense = false }: SkunkCalloutProps) {
  const { styles } = useTheme(baseStyles);
  const scale = useTextScale();
  if (notes.length === 0) return null;
  return (
    <Card
      accessible
      accessibilityLabel={`${notes.join(' ')} Skunk lines are marked on the board.`}
      style={[styles.callout, dense && styles.calloutDense]}
    >
      {notes.map((note) => (
        <Text
          key={note}
          maxFontSizeMultiplier={1.3}
          style={[styles.calloutText, { fontSize: dense ? 14 : scale(typography.body.fontSize) }]}
        >
          {note}
        </Text>
      ))}
      {dense ? null : (
        <Text
          maxFontSizeMultiplier={1.3}
          style={[styles.calloutHint, { fontSize: scale(typography.caption.fontSize) }]}
        >
          Skunk lines are marked on the board.
        </Text>
      )}
    </Card>
  );
}

const baseStyles = StyleSheet.create({
  card: { paddingVertical: spacing.xs, paddingHorizontal: spacing.md, gap: 0 },
  cardDense: { paddingVertical: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingVertical: spacing.sm,
  },
  rowDense: { minHeight: 44, paddingVertical: spacing.xs },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: baseColors.border },
  place: {
    minWidth: 18,
    textAlign: 'center',
    color: baseColors.textSecondary,
    fontWeight: typography.bodyStrong.fontWeight,
    fontVariant: ['tabular-nums'],
  },
  swatch: { width: 12, height: 12, borderRadius: 6 },
  who: { flex: 1 },
  // Short screens: the skunk label sits beside the name instead of under it.
  whoDense: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  name: { color: baseColors.textPrimary, fontWeight: typography.bodyStrong.fontWeight },
  nameDense: { flexShrink: 1 },
  skunk: { color: baseColors.danger, fontWeight: '700' },
  points: {
    color: baseColors.textPrimary,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  pointsEmphasis: { color: baseColors.gold, fontWeight: '800' },
  callout: { gap: spacing.xs, paddingVertical: spacing.md },
  calloutDense: { gap: 0, paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  calloutText: { color: baseColors.danger, fontWeight: typography.bodyStrong.fontWeight },
  calloutHint: { color: baseColors.textSecondary },
});
