import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TRICKS_PER_HAND } from '@/games/spades/engine';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';
import { haptics } from '@/utils/haptics';

interface TricksStepperProps {
  name: string;
  value: number | null;
  suggested?: boolean;
  error?: string | null;
  onChange: (value: number) => void;
}

export function TricksStepper({
  name,
  value,
  suggested = false,
  error,
  onChange,
}: TricksStepperProps) {
  const { styles } = useTheme(baseStyles);
  const step = (delta: -1 | 1) => {
    const next =
      value === null ? (delta < 0 ? 0 : 1) : Math.min(TRICKS_PER_HAND, Math.max(0, value + delta));
    if (next === value) return;
    haptics.selection();
    onChange(next);
  };

  return (
    <View style={[styles.root, suggested && styles.suggested, error && styles.error]}>
      <View style={styles.labelRow}>
        <Text style={styles.label} maxFontSizeMultiplier={1.3}>
          Tricks taken
        </Text>
        {suggested ? (
          <Text style={styles.suggestion} maxFontSizeMultiplier={1.2}>
            Suggested
          </Text>
        ) : null}
      </View>
      <View style={styles.controls}>
        <StepperButton
          icon="remove"
          label={`Decrease ${name} tricks taken`}
          disabled={value === 0}
          onPress={() => step(-1)}
        />
        <Text
          accessible
          accessibilityLabel={`${name} tricks taken, ${value === null ? 'not entered' : value}`}
          accessibilityLiveRegion="polite"
          style={[styles.value, value === null && styles.placeholder]}
          maxFontSizeMultiplier={1.3}
        >
          {value === null ? '—' : value}
        </Text>
        <StepperButton
          icon="add"
          label={`Increase ${name} tricks taken`}
          disabled={value === TRICKS_PER_HAND}
          onPress={() => step(1)}
        />
      </View>
      {error ? (
        <Text style={styles.errorText} accessibilityRole="alert" maxFontSizeMultiplier={1.3}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

interface StepperButtonProps {
  icon: 'add' | 'remove';
  label: string;
  disabled: boolean;
  onPress: () => void;
}

function StepperButton({ icon, label, disabled, onPress }: StepperButtonProps) {
  const { colors, styles } = useTheme(baseStyles);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={4}
      style={({ pressed }) => [
        styles.stepper,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Ionicons name={icon} size={24} color={colors.textPrimary} />
    </Pressable>
  );
}

const baseStyles = StyleSheet.create({
  root: {
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: baseColors.border,
    backgroundColor: baseColors.feltDark,
  },
  suggested: { borderColor: baseColors.gold, borderStyle: 'dashed' },
  error: { borderColor: baseColors.danger },
  labelRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  label: { ...typography.label, color: baseColors.textSecondary },
  suggestion: { ...typography.caption, color: baseColors.gold, fontWeight: '700' },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  stepper: {
    width: 52,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: baseColors.feltLight,
  },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.35 },
  value: {
    minWidth: 44,
    textAlign: 'center',
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    color: baseColors.textPrimary,
  },
  placeholder: { color: baseColors.textSecondary },
  errorText: { ...typography.caption, color: baseColors.danger },
});
