import { MaterialCommunityIcons } from '@expo/vector-icons';
import { memo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { Card } from '@/components/Card';
import { useTextScale } from '@/features/scoreboard/useTextScale';
import { MEDIUM_MIN_WIDTH } from '@/hooks/useResponsive';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';

import type { HeartsHistoryRow } from './history';

interface HeartsHistoryProps {
  /** Newest-first rows from `buildHeartsHistory`. */
  rows: readonly HeartsHistoryRow[];
  players: readonly [string, string, string, string];
  /** Omit for a read-only list (rows are announced as plain text, not buttons). */
  onPressHand?: (handId: string) => void;
  showTotals?: boolean;
}

interface RowViewProps {
  row: HeartsHistoryRow;
  players: readonly [string, string, string, string];
  pointSize: number;
  metaSize: number;
  showTotals: boolean;
  onPressHand?: (handId: string) => void;
}

function signedPoints(points: number): string {
  return points > 0 ? `+${points}` : `${points}`;
}

/** Compact columns use up to two initials, otherwise the first three letters, at small widths. */
export function compactPlayerName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length > 1)
    return parts
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  const single = parts[0] ?? '';
  return single.length <= 3 ? single : single.slice(0, 3).toUpperCase();
}

function describeHand(row: HeartsHistoryRow, players: readonly string[]): string {
  const scores = row.scores
    .map(
      (score, player) => `${players[player]} ${signedPoints(score.points)}, total ${score.total}`,
    )
    .join('; ');
  const shooter = row.shooter === undefined ? '' : `; ${players[row.shooter]} shot the moon`;
  return `Hand ${row.handNumber}. Dealer ${row.dealerName}. ${row.passLabel}. Queen of spades: ${row.queenTakerName}. ${scores}${shooter}.`;
}

const RowView = memo(function RowView({
  row,
  players,
  pointSize,
  metaSize,
  showTotals,
  onPressHand,
}: RowViewProps) {
  const { colors, styles } = useTheme(baseStyles);
  const content = (
    <>
      <View style={styles.scoreRow}>
        <Text
          maxFontSizeMultiplier={1.2}
          style={[styles.number, { fontSize: pointSize }]}
          importantForAccessibility="no"
        >
          {row.handNumber}
        </Text>
        {row.scores.map((score, player) => (
          <View key={player} style={styles.scoreCell}>
            <Text
              maxFontSizeMultiplier={1.2}
              style={[
                styles.points,
                { fontSize: pointSize },
                score.points < 0 && styles.negative,
                score.points > 0 && styles.positive,
              ]}
              importantForAccessibility="no"
            >
              {signedPoints(score.points)}
            </Text>
            {showTotals ? (
              <Text
                maxFontSizeMultiplier={1.2}
                style={[styles.total, { fontSize: metaSize }]}
                importantForAccessibility="no"
              >
                T {score.total}
              </Text>
            ) : null}
            <View style={styles.statuses} importantForAccessibility="no-hide-descendants">
              {row.queen === player ? (
                <Text maxFontSizeMultiplier={1.2} style={styles.queen}>
                  ♠ Q
                </Text>
              ) : null}
              {row.shooter === player ? (
                <MaterialCommunityIcons
                  name="moon-waning-crescent"
                  size={metaSize + 1}
                  color={colors.gold}
                />
              ) : null}
            </View>
          </View>
        ))}
      </View>
      <Text
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        style={[styles.meta, { fontSize: metaSize }]}
        importantForAccessibility="no"
      >
        Dlr {row.dealerName} · {row.passLabel}
      </Text>
    </>
  );
  const label = describeHand(row, players);

  if (!onPressHand) {
    return (
      <View accessible accessibilityLabel={label} style={styles.row}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => onPressHand(row.id)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Opens this hand for editing"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
});

export function HeartsHistory({
  rows,
  players,
  onPressHand,
  showTotals = true,
}: HeartsHistoryProps) {
  const { styles } = useTheme(baseStyles);
  const scale = useTextScale();
  const { width, fontScale } = useWindowDimensions();
  const useShortNames = width < MEDIUM_MIN_WIDTH || fontScale > 1.15;
  const pointSize = scale(typography.body.fontSize);
  const metaSize = Math.max(11, scale(typography.caption.fontSize) - 1);
  const headers = players.map((name) => (useShortNames ? compactPlayerName(name) : name));
  const fullNames = players;

  return (
    <Card style={styles.card}>
      <Text
        maxFontSizeMultiplier={1.2}
        style={[styles.title, { fontSize: scale(typography.heading.fontSize) }]}
      >
        Hands
      </Text>
      {rows.length === 0 ? (
        <View style={styles.empty}>
          <Text
            maxFontSizeMultiplier={1.2}
            style={[styles.emptyTitle, { fontSize: scale(typography.heading.fontSize) }]}
          >
            No hands yet
          </Text>
          <Text maxFontSizeMultiplier={1.2} style={[styles.emptyBody, { fontSize: pointSize }]}>
            Enter a hand when play ends. Scores will appear here.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.headerRow}>
            <Text
              maxFontSizeMultiplier={1.2}
              style={[styles.header, styles.number, { fontSize: metaSize }]}
            >
              #
            </Text>
            {headers.map((header, player) => (
              <Text
                key={player}
                maxFontSizeMultiplier={1.2}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                accessibilityLabel={fullNames[player]}
                style={[styles.header, styles.scoreCell, { fontSize: metaSize }]}
              >
                {header}
              </Text>
            ))}
          </View>
          <FlatList
            data={rows}
            keyExtractor={(row) => row.id}
            renderItem={({ item }) => (
              <RowView
                row={item}
                players={players}
                pointSize={pointSize}
                metaSize={metaSize}
                showTotals={showTotals}
                onPressHand={onPressHand}
              />
            )}
            ItemSeparatorComponent={Separator}
            showsVerticalScrollIndicator={false}
          />
        </>
      )}
    </Card>
  );
}

function Separator() {
  const { styles } = useTheme(baseStyles);
  return <View style={styles.separator} />;
}

const baseStyles = StyleSheet.create({
  card: { flex: 1, minHeight: 160, padding: spacing.sm, gap: spacing.xs },
  title: { color: baseColors.textPrimary, fontWeight: typography.heading.fontWeight },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 28,
    paddingHorizontal: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: baseColors.border,
  },
  header: {
    color: baseColors.textSecondary,
    fontWeight: typography.label.fontWeight,
    letterSpacing: typography.label.letterSpacing,
    textAlign: 'center',
  },
  row: {
    minHeight: 64,
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
  pressed: { backgroundColor: baseColors.surfaceRaised },
  scoreRow: { flexDirection: 'row', alignItems: 'flex-start' },
  number: {
    width: 32,
    flexShrink: 0,
    color: baseColors.textSecondary,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  scoreCell: { flex: 1, minWidth: 0, alignItems: 'center' },
  points: {
    color: baseColors.textPrimary,
    fontWeight: typography.bodyStrong.fontWeight,
    fontVariant: ['tabular-nums'],
  },
  positive: { color: baseColors.danger },
  negative: { color: baseColors.success },
  total: { color: baseColors.textSecondary, fontVariant: ['tabular-nums'] },
  statuses: { minHeight: 14, flexDirection: 'row', alignItems: 'center', gap: 2 },
  queen: {
    color: baseColors.textPrimary,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: typography.label.fontWeight,
  },
  meta: { color: baseColors.textSecondary, textAlign: 'center' },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: baseColors.border },
  empty: {
    flex: 1,
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  emptyTitle: { color: baseColors.textPrimary, fontWeight: typography.heading.fontWeight },
  emptyBody: { color: baseColors.textSecondary, textAlign: 'center' },
});
