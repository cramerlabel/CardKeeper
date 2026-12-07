import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/theme';

interface DealerBadgeProps {
  name?: string;
  dense?: boolean;
}

export function DealerBadge({ name, dense = false }: DealerBadgeProps) {
  const label = name ? `Dealer: ${name}` : 'Dealer';
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[styles.badge, dense && styles.dense]}
      importantForAccessibility="yes"
    >
      <Text
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={styles.text}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    minHeight: 20,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.gold,
  },
  dense: { minHeight: 18, paddingHorizontal: spacing.xs },
  text: {
    ...typography.label,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.4,
    color: colors.textOnAccent,
  },
});
