import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import type { PlayerIndex } from '@/games/hearts/engine';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';
import { haptics } from '@/utils/haptics';

interface MoonShortcutProps {
  players: readonly [string, string, string, string];
  activePlayer: PlayerIndex | null;
  onSelect: (player: PlayerIndex) => void;
}

export function MoonShortcut({ players, activePlayer, onSelect }: MoonShortcutProps) {
  const { styles } = useTheme(baseStyles);
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.root, activePlayer !== null && styles.active]}>
      <Button
        label={activePlayer === null ? 'Shot the moon' : `${players[activePlayer]} shot the moon`}
        variant="secondary"
        onPress={() => setOpen((current) => !current)}
      />
      {open ? (
        <View style={styles.chooser} accessibilityLabel="Choose moon shooter">
          {players.map((name, index) => {
            const player = index as PlayerIndex;
            const selected = activePlayer === player;
            return (
              <Pressable
                key={player}
                onPress={() => {
                  haptics.selection();
                  onSelect(player);
                  setOpen(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={`${name} shot the moon`}
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.choice,
                  selected && styles.selected,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  maxFontSizeMultiplier={1.3}
                  style={[styles.choiceText, selected && styles.selectedText]}
                >
                  {name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  root: {
    gap: spacing.sm,
    padding: spacing.xs,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: baseColors.border,
  },
  active: { borderColor: baseColors.gold },
  chooser: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: {
    width: '48%',
    minHeight: 48,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: baseColors.feltDark,
  },
  selected: { backgroundColor: baseColors.gold },
  pressed: { opacity: 0.8 },
  choiceText: { ...typography.bodyStrong, color: baseColors.textPrimary },
  selectedText: { color: baseColors.textOnAccent },
});
