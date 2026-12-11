import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { useTextScale } from '@/features/scoreboard/useTextScale';
import { colors as baseColors, spacing, typography, useTheme } from '@/theme';

import type { SpadesSummaryHighlight, SpadesSummaryRow } from './summary';

function penaltyText(points: number): string {
  return points === 0 ? '0' : `−${points}`;
}

function describeRow(row: SpadesSummaryRow): string {
  const bags = `${row.bags} ${row.bags === 1 ? 'bag' : 'bags'} carried`;
  return `${row.label}: ${row.score} points, ${bags}, bag penalties ${penaltyText(
    row.bagPenalties,
  )}${row.winner ? ', winner' : ''}.`;
}

interface SpadesResultsProps {
  rows: readonly SpadesSummaryRow[];
  dense?: boolean;
}

export function SpadesResults({ rows, dense = false }: SpadesResultsProps) {
  const { styles } = useTheme(baseStyles);
  const scale = useTextScale();
  const nameSize = dense ? 15 : scale(typography.bodyStrong.fontSize + 1);
  const scoreSize = dense ? 24 : scale(typography.heading.fontSize + 5);
  const detailSize = dense ? 12 : scale(typography.caption.fontSize);

  return (
    <Card style={[styles.results, dense && styles.resultsDense]}>
      {rows.map((row, index) => (
        <View
          key={row.team}
          accessible
          accessibilityLabel={describeRow(row)}
          style={[styles.resultRow, dense && styles.resultRowDense, index > 0 && styles.divider]}
        >
          <View style={styles.team} importantForAccessibility="no-hide-descendants">
            <Text
              maxFontSizeMultiplier={1.3}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={[styles.name, { fontSize: nameSize }, row.emphasis && styles.emphasis]}
            >
              {row.label}
            </Text>
            <Text
              maxFontSizeMultiplier={1.2}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={[styles.detail, { fontSize: detailSize }]}
            >
              {row.bags} {row.bags === 1 ? 'bag' : 'bags'} carried · penalties{' '}
              {penaltyText(row.bagPenalties)}
            </Text>
          </View>
          <Text
            maxFontSizeMultiplier={1.3}
            style={[styles.score, { fontSize: scoreSize }, row.emphasis && styles.emphasis]}
            importantForAccessibility="no"
          >
            {row.score}
          </Text>
        </View>
      ))}
    </Card>
  );
}

interface SpadesHighlightsProps {
  highlights: readonly SpadesSummaryHighlight[];
  dense?: boolean;
}

export function SpadesHighlights({ highlights, dense = false }: SpadesHighlightsProps) {
  const { styles } = useTheme(baseStyles);
  const scale = useTextScale();
  if (highlights.length === 0) return null;

  return (
    <Card style={[styles.highlights, dense && styles.highlightsDense]}>
      {highlights.map((highlight) => (
        <View
          key={highlight.key}
          style={styles.highlight}
          accessible
          accessibilityLabel={highlight.text}
        >
          <View
            style={[
              styles.highlightDot,
              highlight.status === 'made' && styles.highlightMade,
              highlight.status === 'failed' && styles.highlightFailed,
              highlight.status === 'mixed' && styles.highlightMixed,
            ]}
            importantForAccessibility="no"
          />
          <Text
            maxFontSizeMultiplier={1.2}
            numberOfLines={dense ? 1 : 2}
            style={[
              styles.highlightText,
              { fontSize: dense ? 13 : scale(typography.body.fontSize) },
            ]}
            importantForAccessibility="no"
          >
            {highlight.text}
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
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  resultRowDense: { minHeight: 48, paddingVertical: spacing.xs },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: baseColors.border },
  team: { flex: 1, minWidth: 0, gap: 2 },
  name: { color: baseColors.textPrimary, fontWeight: typography.bodyStrong.fontWeight },
  detail: { color: baseColors.textSecondary },
  score: {
    minWidth: 54,
    color: baseColors.textPrimary,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
  emphasis: { color: baseColors.gold },
  highlights: { gap: spacing.sm },
  highlightsDense: { gap: spacing.xs, paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  highlight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  highlightDot: {
    width: 8,
    height: 8,
    flexShrink: 0,
    borderRadius: 4,
  },
  highlightMade: { backgroundColor: baseColors.success },
  highlightFailed: { backgroundColor: baseColors.danger },
  highlightMixed: { backgroundColor: baseColors.gold },
  highlightText: { flex: 1, color: baseColors.textPrimary },
});
