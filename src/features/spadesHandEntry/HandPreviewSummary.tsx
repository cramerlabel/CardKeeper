import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { teamLabel } from '@/features/setup/playerNames';
import type { TeamIndex } from '@/games/spades/engine';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';

import type { SpadesScorePreview } from './handEntry';

interface HandPreviewSummaryProps {
  players: readonly [string, string, string, string];
  preview: SpadesScorePreview | null;
  previousTotals: readonly [number, number];
  saveErrors?: readonly string[];
}

const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

export function HandPreviewSummary({
  players,
  preview,
  previousTotals,
  saveErrors = [],
}: HandPreviewSummaryProps) {
  const { colors, styles } = useTheme(baseStyles);
  if (saveErrors.length > 0) {
    return (
      <View style={[styles.box, styles.errorBox]} accessibilityRole="alert">
        <Ionicons name="alert-circle" size={22} color={colors.danger} />
        <View style={styles.messages}>
          {saveErrors.map((error) => (
            <Text key={error} style={styles.errorText}>
              {error}
            </Text>
          ))}
        </View>
      </View>
    );
  }

  if (!preview) {
    return (
      <View style={styles.box} accessibilityRole="summary">
        <Ionicons name="information-circle-outline" size={22} color={colors.textSecondary} />
        <Text style={styles.placeholder} maxFontSizeMultiplier={1.3}>
          Enter every bid and trick count to preview the hand.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.box} accessibilityRole="summary" accessibilityLiveRegion="polite">
      <Text style={styles.heading} maxFontSizeMultiplier={1.3}>
        Hand preview
      </Text>
      <View style={styles.teams}>
        {preview.teams.map((score, index) => {
          const team = index as TeamIndex;
          const points = score.pointsWithPenalty;
          return (
            <View key={team} style={styles.team}>
              <View style={styles.teamHeading}>
                <Text style={styles.teamName} maxFontSizeMultiplier={1.3}>
                  {teamLabel(players, team)}
                </Text>
                <Text style={styles.handPoints} maxFontSizeMultiplier={1.2}>
                  {signed(points)}
                </Text>
              </View>
              <Text style={styles.contract} maxFontSizeMultiplier={1.3}>
                Bid {score.contractBid} · took {score.contractTricks}
              </Text>
              <Breakdown
                label="Bid points"
                value={signed(score.bidPoints)}
                note={score.madeContract ? undefined : 'contract missed'}
              />
              <Breakdown label={`Bags (${score.bagsAdded})`} value={signed(score.bagPoints)} />
              <Breakdown label="Nil" value={signed(score.nilPoints)} />
              <Breakdown
                label="Bag penalty"
                value={score.bagPenalty ? `−${score.bagPenalty}` : '0'}
                warning={score.bagPenalty > 0}
              />
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel} maxFontSizeMultiplier={1.2}>
                  New total
                </Text>
                <Text style={styles.total} maxFontSizeMultiplier={1.2}>
                  {previousTotals[team] + points}
                </Text>
                <Text style={styles.bags} maxFontSizeMultiplier={1.2}>
                  {score.bagsAfter} bags
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

interface BreakdownProps {
  label: string;
  value: string;
  note?: string;
  warning?: boolean;
}

function Breakdown({ label, value, note, warning = false }: BreakdownProps) {
  const { styles } = useTheme(baseStyles);
  return (
    <View style={styles.breakdown}>
      <Text style={styles.breakdownLabel} maxFontSizeMultiplier={1.2}>
        {label}
        {note ? ` · ${note}` : ''}
      </Text>
      <Text style={[styles.breakdownValue, warning && styles.warning]} maxFontSizeMultiplier={1.2}>
        {value}
      </Text>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  box: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: baseColors.gold,
    backgroundColor: baseColors.feltDark,
  },
  errorBox: { flexDirection: 'row', borderColor: baseColors.danger },
  messages: { flex: 1, gap: spacing.xs },
  errorText: { ...typography.bodyStrong, color: baseColors.danger },
  placeholder: { ...typography.body, color: baseColors.textSecondary },
  heading: { ...typography.heading, color: baseColors.textPrimary },
  teams: { gap: spacing.md },
  team: { gap: spacing.xs },
  teamHeading: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  teamName: { ...typography.bodyStrong, flex: 1, color: baseColors.textPrimary },
  handPoints: { ...typography.heading, color: baseColors.gold, fontVariant: ['tabular-nums'] },
  contract: { ...typography.caption, color: baseColors.textSecondary },
  breakdown: { minHeight: 28, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  breakdownLabel: { ...typography.caption, flex: 1, color: baseColors.textSecondary },
  breakdownValue: {
    ...typography.bodyStrong,
    color: baseColors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  warning: { color: baseColors.danger },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: baseColors.border,
  },
  totalLabel: { ...typography.bodyStrong, flex: 1, color: baseColors.textPrimary },
  total: { ...typography.heading, color: baseColors.gold, fontVariant: ['tabular-nums'] },
  bags: {
    ...typography.caption,
    minWidth: 56,
    color: baseColors.textSecondary,
    textAlign: 'right',
  },
});
