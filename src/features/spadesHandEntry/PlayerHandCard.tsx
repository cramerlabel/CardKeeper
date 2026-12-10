import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import type { PlayerIndex, TeamIndex } from '@/games/spades/engine';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';

import { BidPicker } from './BidPicker';
import { TricksStepper } from './TricksStepper';
import type { BidChoice } from './handEntry';

interface PlayerHandCardProps {
  player: PlayerIndex;
  name: string;
  team: TeamIndex;
  dealer: boolean;
  bid: BidChoice | null;
  tricks: number | null;
  suggested?: boolean;
  blindNilEnabled: boolean;
  bidError?: string | null;
  tricksError?: string | null;
  onBidChange: (choice: BidChoice) => void;
  onTricksChange: (value: number) => void;
}

export function PlayerHandCard({
  player,
  name,
  team,
  dealer,
  bid,
  tricks,
  suggested = false,
  blindNilEnabled,
  bidError,
  tricksError,
  onBidChange,
  onTricksChange,
}: PlayerHandCardProps) {
  const { styles } = useTheme(baseStyles);
  return (
    <Card style={styles.card}>
      <View style={styles.identity}>
        <View style={styles.nameBlock}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            maxFontSizeMultiplier={1.3}
            style={styles.name}
          >
            {name}
          </Text>
          <Text style={styles.seat} maxFontSizeMultiplier={1.2}>
            Player {player + 1}
          </Text>
        </View>
        <View style={styles.badges}>
          <View style={styles.teamBadge}>
            <Text style={styles.badgeText} maxFontSizeMultiplier={1.2}>
              TEAM {team === 0 ? 'A' : 'B'}
            </Text>
          </View>
          {dealer ? (
            <View style={styles.dealerBadge} accessibilityLabel={`${name} is dealer`}>
              <Text style={styles.dealerBadgeText} maxFontSizeMultiplier={1.2}>
                DEALER
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label} maxFontSizeMultiplier={1.3}>
          Bid
        </Text>
        <BidPicker
          name={name}
          value={bid}
          blindNilEnabled={blindNilEnabled}
          onChange={onBidChange}
          error={bidError}
        />
      </View>

      <TricksStepper
        name={name}
        value={tricks}
        suggested={suggested}
        error={tricksError}
        onChange={onTricksChange}
      />
    </Card>
  );
}

const baseStyles = StyleSheet.create({
  card: { gap: spacing.md, padding: spacing.md },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  nameBlock: { flex: 1, minWidth: 0 },
  name: { ...typography.heading, color: baseColors.textPrimary },
  seat: { ...typography.caption, color: baseColors.textSecondary },
  badges: { alignItems: 'flex-end', gap: spacing.xs },
  teamBadge: {
    minHeight: 24,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: baseColors.feltDark,
  },
  dealerBadge: {
    minHeight: 24,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: baseColors.gold,
  },
  badgeText: {
    ...typography.caption,
    color: baseColors.gold,
    fontWeight: '700',
  },
  dealerBadgeText: {
    ...typography.caption,
    color: baseColors.textOnAccent,
    fontWeight: '700',
  },
  section: { gap: spacing.xs },
  label: { ...typography.label, color: baseColors.textSecondary },
});
