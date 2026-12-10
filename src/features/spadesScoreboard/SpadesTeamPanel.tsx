import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Card } from '@/components/Card';
import { teamPlayers, type PlayerIndex, type TeamIndex } from '@/games/spades/engine';
import type { DraftBid } from '@/games/spades/store';
import { effectiveName, teamLabel } from '@/features/setup/playerNames';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';
import { useTextScale } from '@/features/scoreboard/useTextScale';

import { describeContract } from './contracts';

export type SpadesPanelState = 'normal' | 'nearTarget' | 'nearFloor';

export interface SpadesTeamPanelProps {
  team: TeamIndex;
  players: readonly [string, string, string, string];
  total: number;
  bags: number;
  target: number;
  floor: number;
  leading: boolean;
  dealer: PlayerIndex;
  draftBids: readonly (DraftBid | null)[] | null;
  dense?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function spadesPanelState(total: number, target: number, floor: number): SpadesPanelState {
  if (total <= floor + 50) return 'nearFloor';
  if (total >= target - 50) return 'nearTarget';
  return 'normal';
}

export function spadesProgress(total: number, target: number, floor: number): number {
  const span = target - floor;
  if (span <= 0) return 100;
  return Math.round(Math.min(100, Math.max(0, ((total - floor) / span) * 100)));
}

export function describeSpadesTeamPanel(props: SpadesTeamPanelProps): string {
  const label = teamLabel(props.players, props.team);
  const contract = describeContract(props.draftBids, props.team);
  const state = spadesPanelState(props.total, props.target, props.floor);
  const stateLabel =
    state === 'nearFloor'
      ? `, near floor ${props.floor}`
      : state === 'nearTarget'
        ? `, near target ${props.target}`
        : '';
  const dealerName = teamPlayers(props.team).includes(props.dealer)
    ? `, dealer ${effectiveName(props.players[props.dealer], props.dealer)}`
    : '';

  return `${label}: ${props.total} points${props.leading ? ', leading' : ''}, ${
    props.bags
  } of 10 bags, ${contract.text}, target ${props.target}, floor ${props.floor}${dealerName}${stateLabel}`;
}

export function SpadesTeamPanel(props: SpadesTeamPanelProps) {
  const { team, players, total, bags, target, floor, leading, dealer, draftBids, dense, style } =
    props;
  const { colors, styles } = useTheme(baseStyles);
  const scale = useTextScale();
  const [firstPlayer, secondPlayer] = teamPlayers(team);
  const contract = describeContract(draftBids, team);
  const state = spadesPanelState(total, target, floor);
  const percent = spadesProgress(total, target, floor);
  const scoreSize = dense ? 30 : scale(typography.display.fontSize);
  const carriedBags = Math.min(10, Math.max(0, bags));
  const fillColor =
    state === 'nearFloor'
      ? colors.danger
      : state === 'nearTarget' || leading
        ? colors.gold
        : colors.textSecondary;

  return (
    <Card
      accessible
      accessibilityLabel={describeSpadesTeamPanel(props)}
      style={[
        styles.panel,
        dense && styles.dense,
        leading && styles.leading,
        state === 'nearFloor' && styles.nearFloor,
        style,
      ]}
    >
      <View style={styles.heading}>
        <Text
          maxFontSizeMultiplier={1.2}
          numberOfLines={1}
          style={[styles.teamLabel, { fontSize: scale(typography.label.fontSize) }]}
        >
          TEAM {team === 0 ? 'A' : 'B'}
        </Text>
        {leading ? (
          <View style={styles.leaderBadge} importantForAccessibility="no-hide-descendants">
            <Text maxFontSizeMultiplier={1.2} style={[styles.leaderText, { fontSize: scale(11) }]}>
              LEADING
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.players}>
        <View style={styles.playerNameRow}>
          <Text
            maxFontSizeMultiplier={1.2}
            numberOfLines={1}
            style={[styles.name, { fontSize: scale(typography.bodyStrong.fontSize) }]}
          >
            {effectiveName(players[firstPlayer], firstPlayer)}
          </Text>
          {dealer === firstPlayer ? <DealerMark /> : null}
        </View>
        <Text
          maxFontSizeMultiplier={1.2}
          style={[styles.ampersand, { fontSize: scale(typography.bodyStrong.fontSize) }]}
        >
          &
        </Text>
        <View style={styles.playerNameRow}>
          <Text
            maxFontSizeMultiplier={1.2}
            numberOfLines={1}
            style={[styles.name, { fontSize: scale(typography.bodyStrong.fontSize) }]}
          >
            {effectiveName(players[secondPlayer], secondPlayer)}
          </Text>
          {dealer === secondPlayer ? <DealerMark /> : null}
        </View>
      </View>

      <View style={styles.scoreRow}>
        <Text
          maxFontSizeMultiplier={1.2}
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[
            styles.score,
            {
              fontSize: scoreSize,
              lineHeight: scoreSize + 4,
            },
            leading && styles.scoreLeading,
            state === 'nearFloor' && styles.scoreDanger,
          ]}
        >
          {total}
        </Text>
        <Text
          maxFontSizeMultiplier={1.2}
          numberOfLines={2}
          style={[styles.contract, { fontSize: scale(typography.caption.fontSize) }]}
        >
          {contract.text}
        </Text>
      </View>

      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityLabel={`Progress from floor ${floor} to target ${target}`}
        accessibilityValue={{ min: 0, max: 100, now: percent }}
      >
        <View style={[styles.fill, { backgroundColor: fillColor, width: `${percent}%` }]} />
      </View>

      <View style={styles.bagHeading}>
        <Text
          maxFontSizeMultiplier={1.2}
          style={[styles.bagLabel, { fontSize: scale(typography.caption.fontSize) }]}
        >
          Bags
        </Text>
        <Text
          maxFontSizeMultiplier={1.2}
          style={[
            styles.bagCount,
            bags >= 8 && styles.bagWarning,
            { fontSize: scale(typography.caption.fontSize) },
          ]}
        >
          {bags} / 10
        </Text>
      </View>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={`${bags} bags carried before the next 100 point penalty`}
        accessibilityValue={{ min: 0, max: 10, now: carriedBags }}
        style={styles.pips}
      >
        {Array.from({ length: 10 }, (_, index) => (
          <View
            key={index}
            style={[
              styles.pip,
              index < carriedBags && styles.pipFilled,
              index < carriedBags && bags >= 8 && styles.pipWarning,
            ]}
          />
        ))}
      </View>

      <View style={styles.footer}>
        <Text
          maxFontSizeMultiplier={1.2}
          numberOfLines={1}
          style={[styles.threshold, { fontSize: scale(typography.caption.fontSize) }]}
        >
          First to {target} · floor {floor}
        </Text>
        {state !== 'normal' ? (
          <Text
            maxFontSizeMultiplier={1.2}
            numberOfLines={1}
            style={[
              styles.state,
              state === 'nearFloor' ? styles.stateDanger : styles.stateTarget,
              { fontSize: scale(typography.caption.fontSize) },
            ]}
          >
            {state === 'nearFloor' ? 'Near floor' : 'Near target'}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

function DealerMark() {
  const { styles } = useTheme(baseStyles);
  return (
    <View style={styles.dealerBadge} accessibilityLabel="Dealer">
      <Text maxFontSizeMultiplier={1.2} style={styles.dealerText}>
        D
      </Text>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  panel: {
    gap: spacing.xs,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  dense: { gap: 2, padding: spacing.sm },
  leading: {
    borderColor: baseColors.gold,
    backgroundColor: baseColors.surfaceRaised,
  },
  nearFloor: { borderColor: baseColors.danger },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  teamLabel: {
    color: baseColors.textSecondary,
    fontWeight: typography.label.fontWeight,
    letterSpacing: typography.label.letterSpacing,
  },
  leaderBadge: {
    minHeight: 20,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: baseColors.gold,
  },
  leaderText: {
    color: baseColors.textOnAccent,
    fontWeight: typography.label.fontWeight,
    letterSpacing: 0.5,
  },
  players: {
    minHeight: 24,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  playerNameRow: {
    maxWidth: '100%',
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  name: {
    flexShrink: 1,
    color: baseColors.textPrimary,
    fontWeight: typography.bodyStrong.fontWeight,
  },
  ampersand: {
    color: baseColors.textSecondary,
    fontWeight: typography.bodyStrong.fontWeight,
  },
  dealerBadge: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: baseColors.gold,
  },
  dealerText: {
    color: baseColors.textOnAccent,
    fontWeight: typography.label.fontWeight,
    fontSize: 11,
    lineHeight: 14,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  score: {
    minWidth: 0,
    flexShrink: 1,
    color: baseColors.textPrimary,
    fontWeight: typography.display.fontWeight,
    fontVariant: ['tabular-nums'],
  },
  scoreLeading: { color: baseColors.gold },
  scoreDanger: { color: baseColors.danger },
  contract: {
    maxWidth: '55%',
    paddingBottom: 3,
    color: baseColors.textSecondary,
    textAlign: 'right',
    fontWeight: typography.caption.fontWeight,
  },
  track: {
    height: 8,
    overflow: 'hidden',
    borderRadius: radius.pill,
    backgroundColor: baseColors.feltDark,
  },
  fill: { height: '100%', borderRadius: radius.pill },
  bagHeading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  bagLabel: {
    color: baseColors.textSecondary,
    fontWeight: typography.caption.fontWeight,
  },
  bagCount: {
    color: baseColors.textPrimary,
    fontWeight: typography.bodyStrong.fontWeight,
    fontVariant: ['tabular-nums'],
  },
  bagWarning: { color: baseColors.gold },
  pips: { flexDirection: 'row', gap: spacing.xs },
  pip: {
    minWidth: 0,
    flex: 1,
    height: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: baseColors.borderStrong,
    backgroundColor: baseColors.feltDark,
  },
  pipFilled: {
    borderColor: baseColors.textSecondary,
    backgroundColor: baseColors.textSecondary,
  },
  pipWarning: {
    borderColor: baseColors.gold,
    backgroundColor: baseColors.gold,
  },
  footer: {
    minHeight: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  threshold: {
    flexShrink: 1,
    color: baseColors.textSecondary,
    fontWeight: typography.caption.fontWeight,
  },
  state: { fontWeight: typography.bodyStrong.fontWeight },
  stateDanger: { color: baseColors.danger },
  stateTarget: { color: baseColors.gold },
});
