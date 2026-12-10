import { Pressable, StyleSheet, Text, View } from 'react-native';

import { laneColor } from '@/features/cribbageBoard/laneColors';
import { useTextScale } from '@/features/scoreboard/useTextScale';
import type { PlayerIndex } from '@/games/cribbage/engine';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';

interface PlayerChipsProps {
  names: readonly string[];
  totals: readonly number[];
  selected: PlayerIndex;
  /** Dealer of the deal being scored; marked on their chip. */
  dealer: PlayerIndex;
  onSelect: (player: PlayerIndex) => void;
}

/** One chip per player (2–3) with the peg colour, name, current total and a dealer mark. */
export function PlayerChips({ names, totals, selected, dealer, onSelect }: PlayerChipsProps) {
  const { styles } = useTheme(baseStyles);
  const scale = useTextScale();

  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Player">
      {names.map((name, index) => {
        const player = index as PlayerIndex;
        const isSelected = player === selected;
        const isDealer = player === dealer;
        return (
          <Pressable
            key={index}
            accessibilityRole="radio"
            accessibilityLabel={`${name}, ${totals[index] ?? 0} points${isDealer ? ', dealer' : ''}`}
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(player)}
            style={[styles.chip, isSelected && styles.selected]}
          >
            <View style={styles.nameRow}>
              <View style={[styles.swatch, { backgroundColor: laneColor(index) }]} />
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
                style={[styles.name, { fontSize: scale(typography.caption.fontSize) }]}
              >
                {name}
              </Text>
            </View>
            <View style={styles.totalRow}>
              <Text
                maxFontSizeMultiplier={1.3}
                style={[styles.total, { fontSize: scale(18), lineHeight: scale(22) }]}
              >
                {totals[index] ?? 0}
              </Text>
              {isDealer ? (
                <Text
                  maxFontSizeMultiplier={1.2}
                  style={[styles.dealer, { fontSize: scale(10) }]}
                  numberOfLines={1}
                >
                  DEALER
                </Text>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  chip: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: baseColors.borderStrong,
    backgroundColor: baseColors.surface,
  },
  selected: { borderColor: baseColors.gold, backgroundColor: baseColors.surfaceRaised },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  swatch: { width: 10, height: 10, borderRadius: 5 },
  name: { flexShrink: 1, color: baseColors.textPrimary, fontWeight: '700' },
  totalRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  total: { color: baseColors.textPrimary, fontWeight: '800', fontVariant: ['tabular-nums'] },
  dealer: { color: baseColors.gold, fontWeight: '800', letterSpacing: 0.8 },
});
