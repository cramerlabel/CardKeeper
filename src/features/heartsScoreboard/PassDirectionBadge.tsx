import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTextScale } from '@/features/scoreboard/useTextScale';
import { PASS_LABELS, type PassDirection } from '@/games/hearts/engine';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';

interface PassDirectionBadgeProps {
  handNumber: number;
  direction: PassDirection;
  dense?: boolean;
}

const ICONS: Record<PassDirection, ComponentProps<typeof MaterialCommunityIcons>['name']> = {
  left: 'arrow-left',
  right: 'arrow-right',
  across: 'swap-horizontal',
  hold: 'minus-circle-outline',
};

export function PassDirectionBadge({
  handNumber,
  direction,
  dense = false,
}: PassDirectionBadgeProps) {
  const { colors, styles } = useTheme(baseStyles);
  const scale = useTextScale();
  const passText = direction === 'hold' ? 'No pass this hand' : PASS_LABELS[direction];
  const label = `Hand ${handNumber} · ${passText}`;

  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[styles.badge, dense && styles.dense]}
      importantForAccessibility="yes"
    >
      <MaterialCommunityIcons
        name={ICONS[direction]}
        size={dense ? 16 : scale(18)}
        color={colors.gold}
      />
      <Text
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={[styles.text, { fontSize: dense ? 14 : scale(typography.bodyStrong.fontSize) }]}
      >
        {label}
      </Text>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  badge: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: baseColors.borderStrong,
    backgroundColor: baseColors.surface,
  },
  dense: { paddingVertical: spacing.xs },
  text: {
    flexShrink: 1,
    color: baseColors.textPrimary,
    fontWeight: typography.bodyStrong.fontWeight,
  },
});
