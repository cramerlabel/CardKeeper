import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Card } from '@/components/Card';
import { useTextScale } from '@/features/scoreboard/useTextScale';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';

import { DealerBadge } from './DealerBadge';
import { dangerLevel } from './history';

interface HeartsPlayerPanelProps {
  name: string;
  total: number;
  target: number;
  rank: number;
  leading: boolean;
  tiedLeader: boolean;
  dealer: boolean;
  lastHandPoints?: number;
  /** Compact presentation for short landscape windows. */
  dense?: boolean;
  style?: StyleProp<ViewStyle>;
}

function signedPoints(points: number): string {
  return points > 0 ? `+${points}` : `${points}`;
}

export function describeHeartsPanel(
  name: string,
  total: number,
  rank: number,
  leading: boolean,
  tiedLeader: boolean,
  dealer: boolean,
  lastHandPoints?: number,
): string {
  const status = leading ? (tiedLeader ? ', tied for lead' : ', leading') : '';
  const lastHand =
    lastHandPoints === undefined ? '' : `, last hand ${signedPoints(lastHandPoints)} points`;
  return `${name}: ${total} points, rank ${rank}${status}${dealer ? ', dealer' : ''}${lastHand}`;
}

export function HeartsPlayerPanel({
  name,
  total,
  target,
  rank,
  leading,
  tiedLeader,
  dealer,
  lastHandPoints,
  dense = false,
  style,
}: HeartsPlayerPanelProps) {
  const { colors, styles } = useTheme(baseStyles);
  const scale = useTextScale();
  const scoreSize = dense ? 28 : scale(typography.display.fontSize);
  const danger = dangerLevel(total, target);
  const percent =
    total < 0 || target <= 0 ? 0 : Math.min(100, Math.max(0, Math.round((total / target) * 100)));

  return (
    <Card
      accessible
      accessibilityLabel={describeHeartsPanel(
        name,
        total,
        rank,
        leading,
        tiedLeader,
        dealer,
        lastHandPoints,
      )}
      style={[styles.panel, dense && styles.dense, leading && styles.leading, style]}
    >
      <View style={styles.nameRow}>
        <Text
          maxFontSizeMultiplier={1.2}
          numberOfLines={1}
          style={[styles.name, { fontSize: dense ? 14 : scale(typography.bodyStrong.fontSize) }]}
        >
          {name}
        </Text>
        <Text
          maxFontSizeMultiplier={1.2}
          style={[styles.rank, leading && styles.rankLeading, { fontSize: dense ? 12 : scale(13) }]}
        >
          #{rank}
        </Text>
        {leading ? (
          <View style={styles.crown} importantForAccessibility="no-hide-descendants">
            <MaterialCommunityIcons
              name="crown"
              size={dense ? 12 : scale(14)}
              color={colors.textOnAccent}
            />
          </View>
        ) : null}
      </View>
      <View style={styles.scoreRow}>
        <Text
          maxFontSizeMultiplier={1.2}
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[
            styles.score,
            { fontSize: scoreSize, lineHeight: scoreSize + 4 },
            leading && styles.scoreLeading,
          ]}
        >
          {total}
        </Text>
        {lastHandPoints !== undefined ? (
          <Text
            maxFontSizeMultiplier={1.2}
            numberOfLines={1}
            style={[
              styles.delta,
              lastHandPoints < 0 && styles.deltaGood,
              { fontSize: dense ? 11 : scale(typography.caption.fontSize) },
            ]}
          >
            {signedPoints(lastHandPoints)}
          </Text>
        ) : null}
      </View>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityLabel={`Danger progress toward ${target} points`}
        accessibilityValue={{ min: 0, max: 100, now: percent }}
      >
        <View
          style={[
            styles.fill,
            {
              backgroundColor:
                danger === 'none'
                  ? colors.textSecondary
                  : danger === 'warning'
                    ? colors.gold
                    : colors.danger,
            },
            { width: `${total <= 0 ? 0 : Math.max(percent, 2)}%` },
          ]}
        />
      </View>
      <View style={styles.footer}>
        {dealer ? <DealerBadge dense={dense} /> : <View />}
        <Text
          maxFontSizeMultiplier={1.2}
          numberOfLines={1}
          style={[styles.target, { fontSize: dense ? 11 : scale(typography.caption.fontSize) }]}
        >
          to {target}
        </Text>
      </View>
    </Card>
  );
}

const baseStyles = StyleSheet.create({
  panel: {
    minHeight: 142,
    gap: spacing.xs,
    padding: spacing.sm,
    borderWidth: 2,
    borderColor: baseColors.border,
  },
  dense: { minHeight: 104, padding: spacing.xs, gap: 2 },
  leading: { borderColor: baseColors.gold },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  name: {
    flex: 1,
    color: baseColors.textPrimary,
    fontWeight: typography.bodyStrong.fontWeight,
  },
  rank: {
    color: baseColors.textSecondary,
    fontWeight: typography.label.fontWeight,
    fontVariant: ['tabular-nums'],
  },
  rankLeading: { color: baseColors.gold },
  crown: { padding: 3, borderRadius: radius.pill, backgroundColor: baseColors.gold },
  scoreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  score: {
    minWidth: 0,
    flexShrink: 1,
    color: baseColors.textPrimary,
    fontWeight: typography.display.fontWeight,
    fontVariant: ['tabular-nums'],
  },
  scoreLeading: { color: baseColors.gold },
  delta: {
    color: baseColors.danger,
    fontWeight: typography.bodyStrong.fontWeight,
    fontVariant: ['tabular-nums'],
  },
  deltaGood: { color: baseColors.success },
  track: {
    height: 8,
    overflow: 'hidden',
    borderRadius: radius.pill,
    backgroundColor: baseColors.feltDark,
  },
  fill: { height: '100%', borderRadius: radius.pill },
  footer: {
    minHeight: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  target: { color: baseColors.textSecondary, fontWeight: typography.caption.fontWeight },
});
