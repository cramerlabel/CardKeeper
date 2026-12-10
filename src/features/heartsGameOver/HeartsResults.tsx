import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { useTextScale } from '@/features/scoreboard/useTextScale';
import { colors as baseColors, spacing, typography, useTheme } from '@/theme';

import type { HeartsSummaryHighlight, HeartsSummaryRow } from './summary';

function ordinal(rank: number): string {
  if (rank % 100 >= 11 && rank % 100 <= 13) return `${rank}th`;
  if (rank % 10 === 1) return `${rank}st`;
  if (rank % 10 === 2) return `${rank}nd`;
  if (rank % 10 === 3) return `${rank}rd`;
  return `${rank}th`;
}

function describeRow(row: HeartsSummaryRow): string {
  return `${row.name}: ${ordinal(row.rank)}, ${row.total} points, ${row.cleanHands} clean hands${row.winner ? ', winner' : ''}.`;
}

interface HeartsResultsProps {
  rows: readonly HeartsSummaryRow[];
  dense?: boolean;
}

export function HeartsResults({ rows, dense = false }: HeartsResultsProps) {
  const { styles } = useTheme(baseStyles);
  const scale = useTextScale();
  const nameSize = dense ? 15 : scale(typography.bodyStrong.fontSize + 1);
  const pointsSize = dense ? 22 : scale(typography.heading.fontSize + 4);
  const captionSize = dense ? 12 : scale(typography.caption.fontSize);

  return (
    <Card style={[styles.results, dense && styles.resultsDense]}>
      {rows.map((row, index) => (
        <View
          key={row.player}
          accessible
          accessibilityLabel={describeRow(row)}
          style={[styles.resultRow, dense && styles.resultRowDense, index > 0 && styles.divider]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[styles.place, { fontSize: captionSize }]}
            importantForAccessibility="no"
          >
            {ordinal(row.rank)}
          </Text>
          <View style={styles.who} importantForAccessibility="no">
            <Text
              maxFontSizeMultiplier={1.3}
              numberOfLines={1}
              style={[styles.name, { fontSize: nameSize }, row.emphasis && styles.emphasized]}
            >
              {row.name}
            </Text>
            <Text
              maxFontSizeMultiplier={1.2}
              numberOfLines={1}
              style={[styles.stats, { fontSize: captionSize }]}
            >
              {row.cleanHands} clean {row.cleanHands === 1 ? 'hand' : 'hands'}
              {row.moons > 0 ? ` · ${row.moons} ${row.moons === 1 ? 'moon' : 'moons'}` : ''}
              {row.queens > 0 ? ` · ${row.queens} ${row.queens === 1 ? 'queen' : 'queens'}` : ''}
            </Text>
          </View>
          <Text
            maxFontSizeMultiplier={1.3}
            style={[styles.points, { fontSize: pointsSize }, row.emphasis && styles.emphasized]}
          >
            {row.total}
          </Text>
        </View>
      ))}
    </Card>
  );
}

interface HeartsHighlightsProps {
  highlights: readonly HeartsSummaryHighlight[];
  dense?: boolean;
}

export function HeartsHighlights({ highlights, dense = false }: HeartsHighlightsProps) {
  const { styles } = useTheme(baseStyles);
  const scale = useTextScale();
  if (highlights.length === 0) return null;

  return (
    <Card style={[styles.highlights, dense && styles.highlightsDense]}>
      {highlights.map((highlight) => (
        <View
          key={highlight.key}
          accessible
          accessibilityLabel={`${highlight.label}: ${highlight.detail}`}
          style={styles.highlight}
        >
          <Text
            maxFontSizeMultiplier={1.2}
            style={[
              styles.highlightLabel,
              { fontSize: dense ? 12 : scale(typography.caption.fontSize) },
            ]}
            importantForAccessibility="no"
          >
            {highlight.label}
          </Text>
          <Text
            maxFontSizeMultiplier={1.2}
            numberOfLines={2}
            style={[
              styles.highlightDetail,
              { fontSize: dense ? 13 : scale(typography.body.fontSize) },
            ]}
            importantForAccessibility="no"
          >
            {highlight.detail}
          </Text>
        </View>
      ))}
    </Card>
  );
}

const baseStyles = StyleSheet.create({
  results: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  resultsDense: { paddingVertical: 0 },
  resultRow: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  resultRowDense: { minHeight: 48, paddingVertical: spacing.xs },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: baseColors.border },
  place: {
    width: 32,
    flexShrink: 0,
    color: baseColors.textSecondary,
    fontWeight: typography.label.fontWeight,
    textAlign: 'center',
  },
  who: { flex: 1, minWidth: 0 },
  name: { color: baseColors.textPrimary, fontWeight: typography.bodyStrong.fontWeight },
  stats: { color: baseColors.textSecondary },
  points: {
    minWidth: 42,
    color: baseColors.textPrimary,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
  emphasized: { color: baseColors.gold },
  highlights: { gap: spacing.sm },
  highlightsDense: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  highlight: { gap: 2 },
  highlightLabel: {
    color: baseColors.gold,
    fontWeight: typography.label.fontWeight,
    letterSpacing: typography.label.letterSpacing,
    textTransform: 'uppercase',
  },
  highlightDetail: { color: baseColors.textPrimary },
});
