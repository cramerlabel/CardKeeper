import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PlayerIndex } from '@/games/hearts/engine';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';
import { haptics } from '@/utils/haptics';

interface QueenPickerProps {
  players: readonly [string, string, string, string];
  value: PlayerIndex | null;
  onChange: (player: PlayerIndex) => void;
  columns?: 2 | 4;
  error?: string | null;
}

export function QueenPicker({ players, value, onChange, columns = 2, error }: QueenPickerProps) {
  const { styles } = useTheme(baseStyles);
  return (
    <View style={styles.root}>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Queen taker">
        {players.map((name, index) => {
          const player = index as PlayerIndex;
          const selected = value === player;
          return (
            <Pressable
              key={player}
              onPress={() => {
                haptics.selection();
                onChange(player);
              }}
              accessibilityRole="radio"
              accessibilityLabel={`${name}, took the queen of spades`}
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.chip,
                columns === 4 && styles.chipWide,
                selected && styles.selected,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.suit, selected && styles.selectedText]}>♠Q</Text>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                maxFontSizeMultiplier={1.3}
                style={[styles.name, selected && styles.selectedText]}
              >
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  root: { gap: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    width: '48%',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: baseColors.borderStrong,
    backgroundColor: baseColors.feltDark,
  },
  chipWide: { flex: 1, width: 'auto' },
  selected: { borderColor: baseColors.gold, backgroundColor: baseColors.gold },
  pressed: { opacity: 0.8 },
  suit: { ...typography.bodyStrong, color: baseColors.textPrimary },
  name: { ...typography.bodyStrong, flex: 1, minWidth: 0, color: baseColors.textPrimary },
  selectedText: { color: baseColors.textOnAccent },
  error: { ...typography.caption, color: baseColors.danger },
});
