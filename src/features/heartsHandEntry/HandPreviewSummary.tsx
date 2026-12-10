import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import type { MoonRule } from '@/games/hearts/engine';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';

import type { HeartsScorePreview } from './handEntry';

interface HandPreviewSummaryProps {
  players: readonly [string, string, string, string];
  preview: HeartsScorePreview | null;
  moonRule: MoonRule;
  saveErrors?: readonly string[];
}

const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

export function HandPreviewSummary({
  players,
  preview,
  moonRule,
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
        <Text style={styles.placeholder}>Complete the hand to preview points.</Text>
      </View>
    );
  }

  return (
    <View style={styles.box} accessibilityRole="summary" accessibilityLiveRegion="polite">
      <View style={styles.headingRow}>
        <Text style={styles.heading}>Hand preview</Text>
        <Text style={styles.legend}>Points · New total</Text>
      </View>
      <View style={styles.scores}>
        {players.map((name, player) => (
          <View key={player} style={styles.scoreRow}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={styles.player}
              maxFontSizeMultiplier={1.3}
            >
              {name}
            </Text>
            <Text style={styles.points}>{signed(preview.points[player])}</Text>
            <Text style={styles.total}>{preview.newTotals[player]}</Text>
          </View>
        ))}
      </View>
      {preview.shooter !== null ? (
        <View style={styles.notice}>
          <Ionicons name="moon" size={20} color={colors.gold} />
          <Text style={styles.noticeText}>
            {players[preview.shooter]}
            {moonRule === 'othersAdd' ? ' shot the moon — others +26' : ' −26'}
          </Text>
        </View>
      ) : null}
      {preview.endsGame && preview.winner !== null ? (
        <View style={[styles.notice, styles.gameOver]}>
          <Ionicons name="trophy" size={20} color={colors.gold} />
          <Text style={styles.noticeText}>Game ends: {players[preview.winner]} wins</Text>
        </View>
      ) : null}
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
  headingRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  heading: { ...typography.heading, flex: 1, color: baseColors.textPrimary },
  legend: { ...typography.caption, color: baseColors.textSecondary },
  scores: { gap: spacing.xs },
  scoreRow: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: baseColors.border,
  },
  player: { ...typography.bodyStrong, flex: 1, minWidth: 0, color: baseColors.textPrimary },
  points: {
    width: 64,
    textAlign: 'right',
    ...typography.bodyStrong,
    color: baseColors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  total: {
    width: 72,
    textAlign: 'right',
    ...typography.heading,
    color: baseColors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: baseColors.border,
  },
  noticeText: { ...typography.bodyStrong, flex: 1, color: baseColors.gold },
  gameOver: { borderTopColor: baseColors.gold },
});
