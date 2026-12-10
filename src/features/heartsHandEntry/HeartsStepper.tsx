import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { DealerBadge } from '@/features/heartsScoreboard/DealerBadge';
import { HEARTS_PER_HAND } from '@/games/hearts/engine';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';
import { haptics } from '@/utils/haptics';

interface HeartsStepperProps {
  name: string;
  value: number | null;
  dealer: boolean;
  suggested?: boolean;
  error?: string | null;
  onChange: (value: number) => void;
  style?: StyleProp<ViewStyle>;
}

export function HeartsStepper({
  name,
  value,
  dealer,
  suggested = false,
  error,
  onChange,
  style,
}: HeartsStepperProps) {
  const { styles } = useTheme(baseStyles);
  const step = (delta: -1 | 1) => {
    const next =
      value === null ? (delta < 0 ? 0 : 1) : Math.min(HEARTS_PER_HAND, Math.max(0, value + delta));
    if (next === value) return;
    haptics.selection();
    onChange(next);
  };
  const shown = value === null ? '—' : String(value);

  return (
    <View style={[styles.card, suggested && styles.suggested, error && styles.error, style]}>
      <View style={styles.identity}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={styles.name}
          maxFontSizeMultiplier={1.3}
        >
          {name}
        </Text>
        {dealer ? <DealerBadge dense /> : null}
        {suggested ? (
          <Text style={styles.suggestion} maxFontSizeMultiplier={1.2}>
            Suggested
          </Text>
        ) : null}
        {error ? (
          <Text style={styles.errorText} maxFontSizeMultiplier={1.3}>
            {error}
          </Text>
        ) : null}
      </View>
      <View style={styles.controls}>
        <StepperButton
          icon="remove"
          label={`Decrease ${name} hearts taken`}
          disabled={value === 0}
          onPress={() => step(-1)}
        />
        <Text
          accessible
          accessibilityLabel={`${name} hearts taken, ${value === null ? 'not entered' : value}`}
          accessibilityLiveRegion="polite"
          style={[styles.value, value === null && styles.placeholder]}
          maxFontSizeMultiplier={1.3}
        >
          {shown}
        </Text>
        <StepperButton
          icon="add"
          label={`Increase ${name} hearts taken`}
          disabled={value === HEARTS_PER_HAND}
          onPress={() => step(1)}
        />
      </View>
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
  card: {
    minHeight: 80,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: baseColors.border,
    backgroundColor: baseColors.surface,
  },
  suggested: { borderColor: baseColors.gold, borderStyle: 'dashed' },
  error: { borderColor: baseColors.danger },
  identity: { flex: 1, minWidth: 0, gap: spacing.xs },
  name: { ...typography.bodyStrong, color: baseColors.textPrimary },
  suggestion: { ...typography.caption, color: baseColors.gold, fontWeight: '700' },
  errorText: { ...typography.caption, color: baseColors.danger },
  controls: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepper: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: baseColors.feltDark,
  },
  pressed: { backgroundColor: baseColors.feltLight },
  disabled: { opacity: 0.35 },
  value: {
    width: 38,
    textAlign: 'center',
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    color: baseColors.textPrimary,
  },
  placeholder: { color: baseColors.textSecondary },
});
