import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTextScale } from '@/features/scoreboard/useTextScale';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';

interface QuickPointsProps {
  values: readonly number[];
  /** Points currently entered, highlighted when it matches a shortcut. */
  selected: number | null;
  disabled?: boolean;
  onSelect: (points: number) => void;
}

/** A single row of shortcut buttons for common point values. */
export function QuickPoints({ values, selected, disabled, onSelect }: QuickPointsProps) {
  const { styles } = useTheme(baseStyles);
  const scale = useTextScale();

  return (
    <View style={styles.row} accessibilityRole="toolbar" accessibilityLabel="Common points">
      {values.map((value) => {
        const isSelected = value === selected;
        return (
          <Pressable
            key={value}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={`${value} ${value === 1 ? 'point' : 'points'}`}
            accessibilityState={{ selected: isSelected, disabled: !!disabled }}
            onPress={() => onSelect(value)}
            style={({ pressed }) => [
              styles.button,
              isSelected && styles.selected,
              pressed && styles.pressed,
              disabled && styles.disabled,
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.3}
              style={[
                styles.label,
                { fontSize: scale(typography.bodyStrong.fontSize) },
                isSelected && styles.labelSelected,
              ]}
            >
              {value}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  button: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: baseColors.borderStrong,
    backgroundColor: baseColors.feltDark,
  },
  selected: { backgroundColor: baseColors.gold, borderColor: baseColors.gold },
  pressed: { backgroundColor: baseColors.feltLight },
  disabled: { opacity: 0.4 },
  label: { color: baseColors.textPrimary, fontWeight: '700', fontVariant: ['tabular-nums'] },
  labelSelected: { color: baseColors.textOnAccent },
});
