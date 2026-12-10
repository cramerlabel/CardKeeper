import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors as baseColors, spacing, typography, useTheme } from '@/theme';

import { Button } from './Button';
import { ScreenContainer } from './ScreenContainer';

interface ErrorFallbackProps {
  error: Error;
  onRetry: () => void;
  /** Wipes saved games so a corrupted save can't keep crashing the app. */
  onReset: () => void;
}

export function ErrorFallback({ error, onRetry, onReset }: ErrorFallbackProps) {
  const { colors, styles } = useTheme(baseStyles);
  return (
    <ScreenContainer scroll style={styles.container}>
      <View style={styles.icon}>
        <MaterialCommunityIcons name="alert-circle-outline" size={48} color={colors.gold} />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        Something went wrong
      </Text>
      <Text style={styles.body}>
        Card Keeper hit an unexpected problem. Your saved game is untouched — try again first.
      </Text>
      {__DEV__ ? <Text style={styles.detail}>{error.message}</Text> : null}
      <View style={styles.actions}>
        <Button label="Try again" onPress={onRetry} />
        <Button label="Reset saved data" variant="secondary" onPress={onReset} />
      </View>
    </ScreenContainer>
  );
}

const baseStyles = StyleSheet.create({
  container: { justifyContent: 'center', alignItems: 'center', gap: spacing.lg },
  icon: { alignItems: 'center' },
  title: { ...typography.title, color: baseColors.textPrimary, textAlign: 'center' },
  body: { ...typography.body, color: baseColors.textSecondary, textAlign: 'center' },
  detail: { ...typography.caption, color: baseColors.danger, textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: spacing.md },
});
