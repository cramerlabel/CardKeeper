import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { colors as baseColors, radius, shadows, spacing, useTheme } from '@/theme';

interface CardProps extends Pick<ViewProps, 'accessibilityLabel' | 'accessible'> {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, style, ...a11y }: CardProps) {
  const { styles } = useTheme(baseStyles);
  return (
    <View style={[styles.card, style]} {...a11y}>
      {children}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  card: {
    backgroundColor: baseColors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: baseColors.border,
    padding: spacing.lg,
    ...shadows.card,
  },
});
