import { memo } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Card } from '@/components/Card';
import { useTextScale } from '@/features/scoreboard/useTextScale';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';

import type { SpadesHistoryRow, SpadesHistoryTeam } from './history';

export interface SpadesHistoryProps {
  /** Newest-first rows from `buildSpadesHistory`. */
  rows: readonly SpadesHistoryRow[];
  /** Omit for a read-only result/history view. */
  onPressHand?: (handId: string) => void;
  style?: StyleProp<ViewStyle>;
}

interface RowViewProps {
  row: SpadesHistoryRow;
  pointSize: number;
  metaSize: number;
  onPressHand?: (handId: string) => void;
}

function signedPoints(points: number): string {
  return points > 0 ? `+${points}` : `${points}`;
}

function describeHistoryRow(row: SpadesHistoryRow): string {
  const teams = row.teams
    .map(
      (team) =>
        `${team.label}, bid ${team.bidLabel}, ${team.tricks} contract tricks, ${signedPoints(
          team.points,
        )} points, total ${team.runningTotal}, ${team.bags} bags${
          team.bagPenalty === undefined ? '' : `, bag penalty ${team.bagPenalty}`
        }${team.missedContract ? ', missed contract' : ''}`,
    )
    .join('; ');
  const nil = row.nilBadges
    .map((badge) => `${badge.playerName} ${badge.label} ${badge.status}`)
    .join('; ');
  return `Hand ${row.handNumber}. Dealer ${row.dealerName}. ${teams}${
    nil.length > 0 ? `. ${nil}` : ''
  }.`;
}

const TeamScore = memo(function TeamScore({
  team,
  pointSize,
  metaSize,
}: {
  team: SpadesHistoryTeam;
  pointSize: number;
  metaSize: number;
}) {
  const { styles } = useTheme(baseStyles);
  return (
    <View style={styles.team}>
      <Text
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[styles.teamName, { fontSize: metaSize }]}
        importantForAccessibility="no"
      >
        {team.label}
      </Text>
      <View style={styles.teamScoreRow}>
        <Text
          maxFontSizeMultiplier={1.2}
          style={[styles.points, { fontSize: pointSize }, team.missedContract && styles.missed]}
          importantForAccessibility="no"
        >
          {signedPoints(team.points)}
        </Text>
        <Text
          maxFontSizeMultiplier={1.2}
          style={[styles.total, { fontSize: metaSize }]}
          importantForAccessibility="no"
        >
          Total {team.runningTotal}
        </Text>
      </View>
      <Text
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[styles.details, { fontSize: metaSize }]}
        importantForAccessibility="no"
      >
        Bid {team.bidLabel} · {team.tricks} tricks · {team.bags} bags
      </Text>
      {team.bagPenalty !== undefined ? (
        <Text
          maxFontSizeMultiplier={1.2}
          style={[styles.penalty, { fontSize: metaSize - 1 }]}
          importantForAccessibility="no"
        >
          -{team.bagPenalty} penalty
        </Text>
      ) : null}
    </View>
  );
});

const RowView = memo(function RowView({ row, pointSize, metaSize, onPressHand }: RowViewProps) {
  const { styles } = useTheme(baseStyles);
  const contents = (
    <>
      <View style={styles.rowHeading} importantForAccessibility="no-hide-descendants">
        <Text maxFontSizeMultiplier={1.2} style={[styles.handNumber, { fontSize: pointSize }]}>
          Hand {row.handNumber}
        </Text>
        <Text
          maxFontSizeMultiplier={1.2}
          numberOfLines={1}
          style={[styles.dealer, { fontSize: metaSize }]}
        >
          Dealer {row.dealerName}
        </Text>
      </View>
      <View style={styles.teams} importantForAccessibility="no-hide-descendants">
        <TeamScore team={row.teams[0]} pointSize={pointSize} metaSize={metaSize} />
        <View style={styles.divider} />
        <TeamScore team={row.teams[1]} pointSize={pointSize} metaSize={metaSize} />
      </View>
      {row.nilBadges.length > 0 || row.missedContract || row.bagPenalty ? (
        <View style={styles.badges} importantForAccessibility="no-hide-descendants">
          {row.nilBadges.map((badge) => (
            <View
              key={badge.player}
              style={[styles.badge, badge.made ? styles.nilMade : styles.nilFailed]}
            >
              <Text
                maxFontSizeMultiplier={1.2}
                numberOfLines={1}
                style={[styles.badgeText, { fontSize: metaSize - 1 }]}
              >
                {badge.label} · {badge.playerName} · {badge.status}
              </Text>
            </View>
          ))}
          {row.missedContract ? (
            <View style={[styles.badge, styles.contractMissed]}>
              <Text
                maxFontSizeMultiplier={1.2}
                style={[styles.badgeText, { fontSize: metaSize - 1 }]}
              >
                Contract missed
              </Text>
            </View>
          ) : null}
          {row.bagPenalty ? (
            <View style={[styles.badge, styles.bagPenalty]}>
              <Text
                maxFontSizeMultiplier={1.2}
                style={[styles.badgeText, { fontSize: metaSize - 1 }]}
              >
                Bag penalty
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </>
  );

  if (!onPressHand) {
    return (
      <View accessible accessibilityLabel={describeHistoryRow(row)} style={styles.row}>
        {contents}
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => onPressHand(row.id)}
      accessibilityRole="button"
      accessibilityLabel={describeHistoryRow(row)}
      accessibilityHint="Opens this hand for editing"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {contents}
    </Pressable>
  );
});

export function SpadesHistory({ rows, onPressHand, style }: SpadesHistoryProps) {
  const { styles } = useTheme(baseStyles);
  const scale = useTextScale();
  const pointSize = scale(typography.bodyStrong.fontSize);
  const metaSize = Math.max(11, scale(typography.caption.fontSize) - 1);

  return (
    <Card style={[styles.card, style]}>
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
            Enter the first hand when play ends. Scores will appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(row) => row.id}
          renderItem={({ item }) => (
            <RowView
              row={item}
              pointSize={pointSize}
              metaSize={metaSize}
              onPressHand={onPressHand}
            />
          )}
          ItemSeparatorComponent={Separator}
          showsVerticalScrollIndicator={false}
        />
      )}
    </Card>
  );
}

function Separator() {
  const { styles } = useTheme(baseStyles);
  return <View style={styles.separator} />;
}

const baseStyles = StyleSheet.create({
  card: { flex: 1, minHeight: 180, padding: spacing.sm, gap: spacing.xs },
  title: { color: baseColors.textPrimary, fontWeight: typography.heading.fontWeight },
  row: {
    minHeight: 64,
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
  },
  pressed: { backgroundColor: baseColors.surfaceRaised },
  rowHeading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  handNumber: {
    color: baseColors.textPrimary,
    fontWeight: typography.bodyStrong.fontWeight,
  },
  dealer: {
    minWidth: 0,
    flexShrink: 1,
    color: baseColors.textSecondary,
    textAlign: 'right',
  },
  teams: { flexDirection: 'row', alignItems: 'stretch' },
  team: { flex: 1, minWidth: 0, gap: 2 },
  divider: {
    width: StyleSheet.hairlineWidth,
    marginHorizontal: spacing.sm,
    backgroundColor: baseColors.border,
  },
  teamName: {
    color: baseColors.textSecondary,
    fontWeight: typography.bodyStrong.fontWeight,
  },
  teamScoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  points: {
    flexShrink: 1,
    color: baseColors.textPrimary,
    fontWeight: typography.bodyStrong.fontWeight,
    fontVariant: ['tabular-nums'],
  },
  missed: { color: baseColors.danger },
  total: {
    color: baseColors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  details: {
    color: baseColors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  penalty: { color: baseColors.danger, fontWeight: typography.label.fontWeight },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  badge: {
    maxWidth: '100%',
    minHeight: 22,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  badgeText: {
    color: baseColors.textPrimary,
    fontWeight: typography.label.fontWeight,
  },
  nilMade: {
    borderColor: baseColors.success,
    backgroundColor: baseColors.feltLight,
  },
  nilFailed: {
    borderColor: baseColors.danger,
    backgroundColor: baseColors.feltDark,
  },
  contractMissed: {
    borderColor: baseColors.danger,
    backgroundColor: baseColors.feltDark,
  },
  bagPenalty: {
    borderColor: baseColors.gold,
    backgroundColor: baseColors.feltLight,
  },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: baseColors.border },
  empty: {
    flex: 1,
    minHeight: 140,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  emptyTitle: { color: baseColors.textPrimary, fontWeight: typography.heading.fontWeight },
  emptyBody: { color: baseColors.textSecondary, textAlign: 'center' },
});
